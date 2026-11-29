import { describe, it, expect, vi } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { refreshStudentUser, startStudentSessionWatch } from '../../src/data/student-session.js';

const student = (extra = {}) => ({ school: '한국초', grade: '4', class: '1', number: 3, name: '학생3', password: 'x', ...extra });

function createStorage(user) {
  const values = new Map(user ? [['currentUser', JSON.stringify(user)]] : []);
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

function setup({ user = { id: 's3', ...student(), theme: 'sea' } } = {}) {
  const fs = createFakeFirestore();
  fs.seed({ students: { s3: student(), other: student({ school: '다른초' }) } });
  const state = { currentUser: user && { ...user } };
  const storage = createStorage(user);
  const saved = () => JSON.parse(storage.getItem('currentUser'));
  return { fs, state, storage, saved };
}

const move = (fs, changes) => fs.updateDoc(fs.doc(fs.db, 'students', 's3'), changes);

describe('로그인한 학생의 최신 정보 확인', () => {
  it('학생 문서 ID로 찾아 바뀐 번호와 이름을 반영하고 다른 설정은 유지한다', async () => {
    const { fs, state, storage, saved } = setup();
    await move(fs, { number: 10, name: '새이름' });
    const user = state.currentUser;
    expect(await refreshStudentUser(user, { ...fs, storage })).toBe(user);
    expect(user).toMatchObject({ id: 's3', number: 10, name: '새이름', theme: 'sea' });
    expect(saved()).toMatchObject({ id: 's3', number: 10, name: '새이름', theme: 'sea' });
  });

  it('본인 문서가 없어도 이름과 번호가 같은 다른 학교 학생의 정보로 바뀌지 않는다', async () => {
    const { fs, state, storage, saved } = setup();
    await fs.deleteDoc(fs.doc(fs.db, 'students', 's3'));
    await refreshStudentUser(state.currentUser, { ...fs, storage });
    expect(state.currentUser.school).toBe('한국초');
    expect(saved().school).toBe('한국초');
  });

  it('교사가 학생 결과를 보는 동안에는 교사의 로그인 정보를 바꾸지 않는다', async () => {
    const teacher = { id: 'kim', isTeacher: true, name: '김교사' };
    const { fs, storage, saved } = setup({ user: teacher });
    await move(fs, { number: 10 });
    await refreshStudentUser({ id: 's3', ...student() }, { ...fs, storage });
    expect(saved()).toEqual(teacher);
    expect(await refreshStudentUser(teacher, { ...fs, storage })).toBe(teacher);
  });

  it('조회에 실패하면 지금 정보를 그대로 쓴다', async () => {
    const { fs, state, storage } = setup();
    const getDoc = async () => { throw new Error('network'); };
    const before = { ...state.currentUser };
    expect(await refreshStudentUser(state.currentUser, { ...fs, getDoc, storage })).toEqual(before);
  });
});

describe('로그인 중 학생 정보가 바뀌면', () => {
  function watch(ctx) {
    const onChanged = vi.fn();
    const onRemoved = vi.fn();
    const watcher = startStudentSessionWatch({ ...ctx.fs, state: ctx.state, storage: ctx.storage, onChanged, onRemoved });
    return { watcher, onChanged, onRemoved };
  }

  it('열려 있는 화면의 로그인 정보에 바로 반영한다', async () => {
    const ctx = setup();
    const { onChanged } = watch(ctx);
    const user = ctx.state.currentUser;
    expect(onChanged).not.toHaveBeenCalled();
    await move(ctx.fs, { school: '새봄초', grade: '5', number: 7 });
    expect(user).toMatchObject({ school: '새봄초', grade: '5', number: 7 });
    expect(ctx.saved()).toMatchObject({ school: '새봄초', grade: '5', number: 7 });
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('학생이 삭제되면 로그인 정보를 지워 더 저장하지 못하게 한다', async () => {
    const ctx = setup();
    const { onRemoved } = watch(ctx);
    await ctx.fs.deleteDoc(ctx.fs.doc(ctx.fs.db, 'students', 's3'));
    expect(ctx.storage.getItem('currentUser')).toBeNull();
    expect(onRemoved).toHaveBeenCalledTimes(1);
  });

  it('로그아웃하거나 교사로 로그인하면 확인을 멈춘다', async () => {
    const ctx = setup();
    const { watcher, onChanged } = watch(ctx);
    ctx.storage.setItem('currentUser', JSON.stringify({ id: 'kim', isTeacher: true }));
    watcher.sync();
    await move(ctx.fs, { number: 10 });
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('교사가 학생 결과를 보려고 잠시 바꾼 화면 정보는 건드리지 않는다', async () => {
    const ctx = setup();
    watch(ctx);
    ctx.state.currentUser = { id: 'someone', number: 1 };
    await move(ctx.fs, { number: 10 });
    expect(ctx.state.currentUser).toEqual({ id: 'someone', number: 1 });
  });

  it('저장해 둔 임시 자료에서만 없다고 나오면 로그아웃하지 않는다', () => {
    const ctx = setup();
    const onRemoved = vi.fn();
    const onSnapshot = (_ref, next) => {
      next({ exists: () => false, metadata: { fromCache: true } });
      return () => {};
    };
    startStudentSessionWatch({ ...ctx.fs, onSnapshot, state: ctx.state, storage: ctx.storage, onChanged: vi.fn(), onRemoved });
    expect(onRemoved).not.toHaveBeenCalled();
  });
});
