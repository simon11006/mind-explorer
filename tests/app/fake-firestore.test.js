import { describe, it, expect, beforeEach } from 'vitest';
import { createFakeFirestore, FakeTimestamp } from '../../src/app/demo/fake-firestore.js';

// 체험 모드는 실제 Firestore 대신 이 엔진을 쓴다. 결과가 실제와 다르면 화면이 체험에서만
// 깨지므로, 앱이 기대는 Firestore 동작을 하나씩 고정한다.
let fs;
beforeEach(() => { fs = createFakeFirestore(); });

async function seedStudents() {
  const ref = fs.collection(fs.db, 'students');
  await fs.setDoc(fs.doc(ref, 's1'), { school: '체험초', grade: '4', class: '2', number: 1, name: '가' });
  await fs.setDoc(fs.doc(ref, 's2'), { school: '체험초', grade: '4', class: '2', number: 2, name: '나' });
  await fs.setDoc(fs.doc(ref, 's3'), { school: '체험초', grade: '4', class: '3', number: 1, name: '다' });
  await fs.setDoc(fs.doc(ref, 's4'), { school: '체험초', grade: '4', name: '반 없음' });
}

describe('쿼리', () => {
  it('where == 여러 개를 모두 만족하는 문서만', async () => {
    await seedStudents();
    const q = fs.query(fs.collection(fs.db, 'students'),
      fs.where('school', '==', '체험초'), fs.where('grade', '==', '4'), fs.where('class', '==', '2'));
    const snap = await fs.getDocs(q);
    expect(snap.docs.map((d) => d.id)).toEqual(['s1', 's2']);
    expect(snap.size).toBe(2);
    expect(snap.empty).toBe(false);
  });

  it('타입이 다르면 같지 않다 — 문자열 "4"와 숫자 4 (앱의 문자열/숫자 재시도 로직이 기대는 동작)', async () => {
    await seedStudents();
    const byNumber = await fs.getDocs(fs.query(fs.collection(fs.db, 'students'), fs.where('grade', '==', 4)));
    expect(byNumber.empty).toBe(true);
  });

  it('필드가 없는 문서는 where/orderBy 결과에서 빠진다', async () => {
    await seedStudents();
    const q = fs.query(fs.collection(fs.db, 'students'), fs.orderBy('class'));
    const snap = await fs.getDocs(q);
    expect(snap.docs.map((d) => d.id)).not.toContain('s4');
  });

  it('orderBy desc + limit', async () => {
    await seedStudents();
    const q = fs.query(fs.collection(fs.db, 'students'), fs.where('class', '==', '2'), fs.orderBy('number', 'desc'), fs.limit(1));
    expect((await fs.getDocs(q)).docs[0].id).toBe('s2');
  });

  it('in, 범위 비교, 중첩 필드', async () => {
    const ref = fs.collection(fs.db, 'sct_tests');
    await fs.setDoc(fs.doc(ref, 'a'), { student: { school: '체험초' }, date: '2026-09-01' });
    await fs.setDoc(fs.doc(ref, 'b'), { student: { school: '체험초' }, date: '2026-09-20' });
    await fs.setDoc(fs.doc(ref, 'c'), { student: { school: '다른초' }, date: '2026-09-25' });
    const q = fs.query(ref, fs.where('student.school', 'in', ['체험초']), fs.where('date', '>=', '2026-09-10'));
    expect((await fs.getDocs(q)).docs.map((d) => d.id)).toEqual(['b']);
  });

  it('orderBy 없으면 문서 ID 순서', async () => {
    const ref = fs.collection(fs.db, 'x');
    await fs.setDoc(fs.doc(ref, 'b'), { v: 1 });
    await fs.setDoc(fs.doc(ref, 'a'), { v: 2 });
    expect((await fs.getDocs(ref)).docs.map((d) => d.id)).toEqual(['a', 'b']);
  });

  it('forEach를 지원한다', async () => {
    await seedStudents();
    const names = [];
    (await fs.getDocs(fs.collection(fs.db, 'students'))).forEach((d) => names.push(d.data().name));
    expect(names).toHaveLength(4);
  });
});

describe('Timestamp', () => {
  it('저장한 Date는 toDate() 되는 Timestamp로 돌아온다', async () => {
    const ref = fs.doc(fs.db, 'teachers', 't1');
    const when = new Date('2026-09-30T01:00:00Z');
    await fs.setDoc(ref, { lastLogin: when });
    const got = (await fs.getDoc(ref)).data().lastLogin;
    expect(got).toBeInstanceOf(FakeTimestamp);
    expect(got.toDate().getTime()).toBe(when.getTime());
  });

  it('Timestamp 범위 조건에 Date를 넘겨도 비교된다', async () => {
    const ref = fs.collection(fs.db, 'relationshipResults');
    await fs.setDoc(fs.doc(ref, 'old'), { testDate: new Date('2026-08-01') });
    await fs.setDoc(fs.doc(ref, 'new'), { testDate: new Date('2026-09-20') });
    const q = fs.query(ref, fs.where('testDate', '>=', new Date('2026-09-01')));
    expect((await fs.getDocs(q)).docs.map((d) => d.id)).toEqual(['new']);
  });
});

describe('쓰기', () => {
  it('addDoc은 새 ID를 만든다', async () => {
    const ref = await fs.addDoc(fs.collection(fs.db, 'emotions'), { emotion: '기뻐' });
    expect(ref.id).toMatch(/^[A-Za-z0-9]{20}$/);
    expect((await fs.getDoc(ref)).data()).toEqual({ emotion: '기뻐' });
  });

  it('updateDoc: 점 경로, increment, arrayUnion', async () => {
    const ref = fs.doc(fs.db, 'worryPosts', 'p1');
    await fs.setDoc(ref, { likes: 1, reactions: { like: 1 }, tags: ['a'] });
    await fs.updateDoc(ref, { likes: fs.increment(2), 'reactions.like': fs.increment(1), tags: fs.arrayUnion('a', 'b') });
    expect((await fs.getDoc(ref)).data()).toEqual({ likes: 3, reactions: { like: 2 }, tags: ['a', 'b'] });
  });

  it('없는 문서를 updateDoc하면 not-found', async () => {
    await expect(fs.updateDoc(fs.doc(fs.db, 'x', 'nope'), { a: 1 })).rejects.toMatchObject({ code: 'not-found' });
  });

  it('setDoc merge는 중첩 맵을 합치고, merge가 없으면 덮어쓴다', async () => {
    const ref = fs.doc(fs.db, 'settings', 'c1');
    await fs.setDoc(ref, { a: 1, nested: { x: 1, y: 1 } });
    await fs.setDoc(ref, { nested: { y: 2 } }, { merge: true });
    expect((await fs.getDoc(ref)).data()).toEqual({ a: 1, nested: { x: 1, y: 2 } });
    await fs.setDoc(ref, { b: 1 });
    expect((await fs.getDoc(ref)).data()).toEqual({ b: 1 });
  });

  it('writeBatch는 commit 때 한 번에 반영된다', async () => {
    const batch = fs.writeBatch(fs.db);
    batch.set(fs.doc(fs.db, 'x', 'a'), { v: 1 });
    batch.set(fs.doc(fs.db, 'x', 'b'), { v: 2 });
    expect(fs.count('x')).toBe(0);
    await batch.commit();
    expect(fs.count('x')).toBe(2);
  });

  it('읽은 객체를 고쳐도 저장본은 그대로다', async () => {
    const ref = fs.doc(fs.db, 'x', 'a');
    await fs.setDoc(ref, { list: [1] });
    const data = (await fs.getDoc(ref)).data();
    data.list.push(2);
    expect((await fs.getDoc(ref)).data().list).toEqual([1]);
  });

  it('없는 문서의 getDoc은 exists()가 false', async () => {
    const snap = await fs.getDoc(fs.doc(fs.db, 'x', 'nope'));
    expect(snap.exists()).toBe(false);
    expect(snap.data()).toBeUndefined();
  });

  it('doc(db, "system", "notice") 같은 경로형 참조와 ref 속성', async () => {
    const ref = fs.doc(fs.db, 'system', 'notice');
    await fs.setDoc(ref, { text: 'hi' });
    const snap = (await fs.getDocs(fs.collection(fs.db, 'system'))).docs[0];
    expect(snap.ref.path).toBe('system/notice');
    await fs.updateDoc(snap.ref, { text: 'bye' });
    expect((await fs.getDoc(ref)).data().text).toBe('bye');
  });
});

describe('세션 저장', () => {
  it('직렬화 → 복원하면 Timestamp까지 그대로', async () => {
    await fs.setDoc(fs.doc(fs.db, 'teachers', 't1'), { name: '체험', at: new Date('2026-09-30T00:00:00Z') });
    const other = createFakeFirestore();
    other.hydrate(fs.serialize());
    const data = (await other.getDoc(other.doc(other.db, 'teachers', 't1'))).data();
    expect(data.name).toBe('체험');
    expect(data.at.toDate().toISOString()).toBe('2026-09-30T00:00:00.000Z');
  });

  it('쓰기마다 onChange를 부른다', async () => {
    let calls = 0;
    const watched = createFakeFirestore({ onChange: () => { calls += 1; } });
    await watched.addDoc(watched.collection(watched.db, 'x'), { a: 1 });
    await watched.setDoc(watched.doc(watched.db, 'x', 'b'), { a: 1 });
    expect(calls).toBe(2);
  });
});
