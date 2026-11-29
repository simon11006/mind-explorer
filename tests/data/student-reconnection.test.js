import { describe, it, expect } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { commitReconnection, findReconnectable, syncCounselingNames } from '../../src/data/student-reconnection.js';

const SCHOOL = '한국초';
const DATE = '2026-11-30';
const who = (number, name, extra = {}) => ({ school: SCHOOL, grade: '4', class: '1', number, name, ...extra });
const flat = (number, studentName, extra = {}) => ({
  school: SCHOOL, grade: '4', class: '1', studentNumber: number, studentName, ...extra,
});
const OLD = { school: SCHOOL, grade: '4', class: '1', number: '3' };

function setup(...seeds) {
  const fs = createFakeFirestore();
  fs.seed({ students: { s1: who(10, '민준') } });
  seeds.forEach((seed) => fs.seed(seed));
  const all = () => JSON.parse(fs.serialize());
  return { fs, all, read: (name) => all()[name] || {} };
}

describe('학생 데이터 재연결', () => {
  const seed = {
    emotions: {
      [`${SCHOOL}_4_1_3_${DATE}`]: flat(3, '민준', { date: DATE }),
      other: flat(3, '졸업생'),
      unknown: flat(3, ''),
    },
    sct_tests: { mine: { student: who('3', '민준') }, other: { student: who(3, '졸업생') } },
    htp_tests: { mine: { studentInfo: who(3, '민준') }, linked: { studentId: 's9', studentInfo: who(3, '민준') } },
    worryPosts: {
      mine: flat(3, '민준', { authorId: 's1', authorName: '민준' }),
      other: flat(3, '민준', { authorId: 's9', authorName: '민준' }),
    },
  };

  it('이름이나 학생 ID가 본인과 맞는 기록만 연결하고, 번호만 같은 기록은 그대로 둔다', async () => {
    const { fs, read } = setup(seed);
    const before = Object.fromEntries(Object.keys(seed).map((name) => [name, read(name)]));
    const found = await findReconnectable('s1', OLD, fs);
    expect(found.counts).toEqual({ emotions: 1, sct: 1, htp: 1, worryPosts: 1 });
    await commitReconnection(found, fs);

    expect(read('emotions')[`${SCHOOL}_4_1_10_${DATE}`]).toMatchObject({ studentNumber: 10, studentName: '민준' });
    expect(read('sct_tests').mine.student).toEqual(who('10', '민준'));
    expect(read('htp_tests').mine.studentInfo).toEqual(who(10, '민준'));
    expect(read('worryPosts').mine).toMatchObject({ authorId: 's1', studentNumber: 10 });
    ['other', 'unknown'].forEach((id) => expect(read('emotions')[id]).toEqual(before.emotions[id]));
    expect(read('sct_tests').other).toEqual(before.sct_tests.other);
    expect(read('htp_tests').linked).toEqual(before.htp_tests.linked);
    expect(read('worryPosts').other).toEqual(before.worryPosts.other);
  });

  it('기존 번호에 이름이 같은 다른 학생이 있으면 막는다', async () => {
    const { fs } = setup(seed, { students: { twin: who('3', '민준') } });
    await expect(findReconnectable('s1', OLD, fs))
      .rejects.toMatchObject({ userMessage: expect.stringContaining('이름이 같은') });
  });

  it('학생이나 기존 정보가 없으면 막는다', async () => {
    const { fs } = setup();
    await expect(findReconnectable('없음', OLD, fs)).rejects.toMatchObject({ userMessage: expect.any(String) });
    await expect(findReconnectable('s1', { ...OLD, class: '' }, fs)).rejects.toMatchObject({ userMessage: expect.any(String) });
  });
});

describe('상담 기록 이름 일괄 변경', () => {
  it('학생 ID가 같은 기록만 바꾸고, 번호만 같은 작년 학생의 기록은 바꾸지 않는다', async () => {
    const lastYear = flat(10, '졸업생');
    const otherId = flat(10, '졸업생', { studentId: '없는학생' });
    const { fs, read } = setup({
      counselingRecords: {
        mine: flat(3, '예전이름', { studentId: 's1' }), same: flat(10, '민준', { studentId: 's1' }), lastYear, otherId,
      },
    });
    expect(await syncCounselingNames(fs)).toEqual({ total: 4, updated: 1, unchanged: 1, unverified: 2 });
    expect(read('counselingRecords').mine).toMatchObject({ studentName: '민준', studentNumber: 3 });
    expect(read('counselingRecords').lastYear).toEqual(lastYear);
    expect(read('counselingRecords').otherId).toEqual(otherId);
  });

  it('바꿀 기록이 500건을 넘어도 모두 바꾼다', async () => {
    const many = Object.fromEntries(Array.from({ length: 600 }, (_, i) => [`c${i}`, flat(10, '예전이름', { studentId: 's1' })]));
    const { fs, read } = setup({ counselingRecords: many });
    let batches = 0;
    const writeBatch = () => { batches += 1; return fs.writeBatch(); };
    expect((await syncCounselingNames({ ...fs, writeBatch })).updated).toBe(600);
    expect(batches).toBe(2);
    expect(Object.values(read('counselingRecords')).every(({ studentName }) => studentName === '민준')).toBe(true);
  });
});
