import { describe, it, expect, vi } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { AI_CONSENT_ITEMS, AI_CONSENT_VERSION, createAiConsent, isAiConsentValid } from '../../src/data/ai-consent.js';
import {
  createAiAccessResolver, fetchTeacherAiState, resolveAiAccess, saveTeacherAiConsent, withdrawTeacherAiConsent,
} from '../../src/data/ai-access-repository.js';
import {
  fetchSharedAiSettings, saveSharedAiClasses, saveSharedAiConsent, saveSharedAiKey,
} from '../../src/data/shared-ai-key-repository.js';
import { renameSchoolRecords } from '../../src/data/school-records.js';
import { FALLBACK_GEMINI_API_KEY } from '../../src/services/default-ai-key.js';

const CLASS = { school: '한국초', grade: '4', class: '1' };
const OTHER = { school: '한국초', grade: '4', class: '2' };
const teacherUser = { id: 'kim', userType: 'teacher', isTeacher: true, ...CLASS };
const studentUser = { id: 's1', userType: 'student', number: 3, ...CLASS };
const ADMIN_KEY = 'sk-admin';

async function setup({ apiKey = '', consent = true, connected = false, teacher = {} } = {}) {
  const fs = createFakeFirestore();
  fs.seed({
    teachers: {
      t1: {
        id: 'kim', name: '김교사', password: 'x', apiKey, ...CLASS,
        ...(consent ? { aiConsent: createAiConsent(CLASS) } : {}), ...teacher,
      },
    },
  });
  await saveSharedAiConsent(fs);
  await saveSharedAiKey(ADMIN_KEY, fs);
  await saveSharedAiClasses(connected ? [CLASS] : [OTHER], fs);
  return fs;
}

const ready = (apiKey) => ({ status: 'ready', apiKey });
const blocked = (status) => ({ status, apiKey: '' });

describe('어떤 API 키를 쓸지 정한다', () => {
  it.each([['교사', teacherUser], ['학생', studentUser]])('%s: 관리자가 연결한 학급이어도 교사 키를 먼저 쓴다', async (_label, user) => {
    expect(await resolveAiAccess(user, await setup({ apiKey: ' AIza-teacher ', connected: true }))).toEqual(ready('AIza-teacher'));
  });

  it.each([['교사', teacherUser], ['학생', studentUser]])('%s: 교사 키가 없고 연결된 학급이면 관리자 키를 쓴다', async (_label, user) => {
    for (const apiKey of ['', null, undefined, '  ', FALLBACK_GEMINI_API_KEY]) {
      expect(await resolveAiAccess(user, await setup({ apiKey, connected: true }))).toEqual(ready(ADMIN_KEY));
    }
  });

  it.each([['교사', teacherUser], ['학생', studentUser]])('%s: 연결되지 않은 학급은 교사 키가 있어야 쓸 수 있다', async (_label, user) => {
    expect(await resolveAiAccess(user, await setup())).toEqual(blocked('no-key'));
    expect(await resolveAiAccess(user, await setup({ apiKey: 'sk-teacher' }))).toEqual(ready('sk-teacher'));
  });

  it('교사가 자기 키를 지우면 관리자 키로, 연결을 해제하면 사용할 수 없게 바뀐다', async () => {
    const fs = await setup({ apiKey: 'sk-teacher', connected: true });
    await fs.updateDoc(fs.doc(fs.db, 'teachers', 't1'), { apiKey: null });
    expect(await resolveAiAccess(studentUser, fs)).toEqual(ready(ADMIN_KEY));
    await saveSharedAiClasses([], fs);
    expect(await resolveAiAccess(studentUser, fs)).toEqual(blocked('no-key'));
  });

  it('학년·반의 자료형이 달라도 같은 학급의 교사를 찾고, 다른 학급 교사의 키는 쓰지 않는다', async () => {
    const fs = await setup({ apiKey: 'sk-teacher', teacher: { grade: 4, class: 1 } });
    expect(await resolveAiAccess(studentUser, fs)).toEqual(ready('sk-teacher'));
    for (const place of [OTHER, { ...CLASS, school: '다른초' }, { ...CLASS, grade: '5' }]) {
      expect((await resolveAiAccess({ ...studentUser, ...place }, fs)).apiKey).not.toBe('sk-teacher');
    }
  });

  it('교사가 여러 명인 학급에서는 동의한 교사의 키만 쓴다', async () => {
    const fs = await setup({ apiKey: 'sk-no-consent', consent: false });
    fs.seed({ teachers: { t2: { id: 'lee', apiKey: 'sk-agreed', aiConsent: createAiConsent(CLASS), ...CLASS } } });
    expect(await resolveAiAccess(studentUser, fs)).toEqual(ready('sk-agreed'));
    expect(await resolveAiAccess(teacherUser, fs)).toEqual(blocked('no-consent'));
  });

  it('관리자는 동의한 뒤 관리자 키를 쓴다', async () => {
    const admin = { id: 'admin', isAdmin: true, isTeacher: true, userType: 'admin' };
    expect(await resolveAiAccess(admin, await setup())).toEqual(ready(ADMIN_KEY));
    const fs = createFakeFirestore();
    expect(await resolveAiAccess(admin, fs)).toEqual(blocked('no-consent'));
    await saveSharedAiConsent(fs);
    expect(await resolveAiAccess(admin, fs)).toEqual(blocked('no-key'));
  });

  it('로그인하지 않았거나 학급 정보가 없으면 쓸 수 없다', async () => {
    const fs = await setup({ connected: true });
    for (const user of [null, {}, { id: 's1', userType: 'student', school: '한국초' }]) {
      expect((await resolveAiAccess(user, fs)).status).not.toBe('ready');
    }
  });
});

describe('동의하지 않으면 AI를 쓸 수 없다', () => {
  it.each([
    ['교사 키', { apiKey: 'sk-teacher' }],
    ['관리자 키', { connected: true }],
  ])('%s가 있어도 교사가 동의하기 전에는 교사와 학생 모두 막는다', async (_label, options) => {
    const fs = await setup({ ...options, consent: false });
    expect(await resolveAiAccess(teacherUser, fs)).toEqual(blocked('no-consent'));
    expect(await resolveAiAccess(studentUser, fs)).toEqual(blocked('no-consent'));
    await saveTeacherAiConsent('kim', fs);
    expect((await resolveAiAccess(teacherUser, fs)).status).toBe('ready');
    expect((await resolveAiAccess(studentUser, fs)).status).toBe('ready');
    await withdrawTeacherAiConsent('kim', fs);
    expect(await resolveAiAccess(studentUser, fs)).toEqual(blocked('no-consent'));
  });

  it('동의한 내용과 시각, 학급을 기록하고 철회한 시각도 남긴다', async () => {
    const fs = await setup({ consent: false });
    const read = () => JSON.parse(fs.serialize()).teachers.t1;
    await saveTeacherAiConsent('kim', fs);
    expect(read().aiConsent).toMatchObject({
      version: AI_CONSENT_VERSION, ...CLASS, items: AI_CONSENT_ITEMS.map(({ id }) => id), withdrawnAt: null,
    });
    expect(Date.parse(read().aiConsent.agreedAt)).not.toBeNaN();
    await withdrawTeacherAiConsent('kim', fs);
    expect(Date.parse(read().aiConsent.withdrawnAt)).not.toBeNaN();
    expect(read().aiConsent.agreedAt).toBeTruthy();
    expect(read()).toMatchObject({ name: '김교사', password: 'x' });
  });

  it('동의 문구가 바뀌거나 담당 학급이 바뀌면 다시 동의해야 한다', () => {
    const consent = createAiConsent(CLASS);
    expect(isAiConsentValid(consent, { ...CLASS, grade: 4, class: 1 })).toBe(true);
    expect(isAiConsentValid(consent, OTHER)).toBe(false);
    expect(isAiConsentValid({ ...consent, version: 'old' }, CLASS)).toBe(false);
    expect(isAiConsentValid({ ...consent, items: consent.items.slice(1) }, CLASS)).toBe(false);
    expect(isAiConsentValid({ ...consent, withdrawnAt: 'x' }, CLASS)).toBe(false);
    [null, undefined, true, {}].forEach((value) => expect(isAiConsentValid(value, CLASS)).toBe(false));
  });

  it('학교 이름만 바뀌면 동의가 유지된다', async () => {
    const fs = await setup({ apiKey: 'sk-teacher' });
    await renameSchoolRecords('한국초', '새봄초', fs);
    expect(await resolveAiAccess({ ...studentUser, school: '새봄초' }, fs)).toEqual(ready('sk-teacher'));
  });

  it('없는 교사의 동의는 저장하지 않는다', async () => {
    const fs = await setup();
    await expect(saveTeacherAiConsent('없음', fs)).rejects.toThrow('교사 정보');
    await expect(saveTeacherAiConsent('', fs)).rejects.toThrow('교사 정보');
  });

  it('관리자는 동의해야 키를 저장할 수 있고, 키를 바꿔도 동의 기록은 남는다', async () => {
    const fs = createFakeFirestore();
    await expect(saveSharedAiKey(ADMIN_KEY, fs)).rejects.toThrow('동의');
    await saveSharedAiConsent(fs);
    await saveSharedAiKey(ADMIN_KEY, fs);
    await saveSharedAiKey('AIza-new', fs);
    expect(await fetchSharedAiSettings(fs)).toMatchObject({ apiKey: 'AIza-new', consented: true });
  });
});

describe('교사 설정 화면에 보여 줄 상태', () => {
  it.each([
    [{ connected: true }, { hasOwnKey: false, connected: true, consented: true }],
    [{ apiKey: 'sk-own', connected: true, consent: false }, { hasOwnKey: true, connected: true, consented: false }],
    [{ apiKey: 'AIza-own' }, { hasOwnKey: true, connected: false, consented: true }],
    [{}, { hasOwnKey: false, connected: false, consented: true }],
  ])('%o', async (options, expected) => {
    const state = await fetchTeacherAiState(teacherUser, await setup(options));
    expect(state).toEqual(expected);
    expect(JSON.stringify(state)).not.toContain(ADMIN_KEY);
  });
});

describe('확인 결과 기억하기', () => {
  const create = (load, user = studentUser) => {
    const state = { user, time: 0 };
    const resolver = createAiAccessResolver({ load, getUser: () => state.user, now: () => state.time, ttl: 1000 });
    return { state, resolver };
  };

  it('잠시 기억하고, 시간이 지나거나 설정을 바꾸면 다시 확인한다', async () => {
    const load = vi.fn().mockResolvedValueOnce(ready('a')).mockResolvedValueOnce(ready('b')).mockResolvedValueOnce(blocked('no-key'));
    const { state, resolver } = create(load);
    expect(await Promise.all([resolver.resolve(), resolver.resolve()])).toEqual([ready('a'), ready('a')]);
    expect(load).toHaveBeenCalledTimes(1);
    state.time = 1001;
    expect(await resolver.resolve()).toEqual(ready('b'));
    resolver.clear();
    expect(await resolver.resolve()).toEqual(blocked('no-key'));
  });

  it('다른 사람으로 로그인하거나 로그아웃하면 이전 결과를 쓰지 않는다', async () => {
    const load = vi.fn(async (user) => (user.class === '1' ? ready('a') : blocked('no-key')));
    const { state, resolver } = create(load);
    expect(await resolver.resolve()).toEqual(ready('a'));
    state.user = { ...studentUser, class: '2' };
    expect(await resolver.resolve()).toEqual(blocked('no-key'));
    state.user = null;
    expect((await resolver.resolve()).status).toBe('no-user');
  });

  it('확인하는 동안 사용자가 바뀌면 이전 사용자의 요청에도 키를 주지 않는다', async () => {
    let finish;
    const load = vi.fn((user) => (user.class === '1'
      ? new Promise((resolve) => { finish = resolve; })
      : Promise.resolve(blocked('no-key'))));
    const { state, resolver } = create(load);
    const first = resolver.resolve();
    state.user = { ...studentUser, class: '2' };
    finish(ready('a'));
    expect((await first).apiKey).toBe('');
    expect(await resolver.resolve()).toEqual(blocked('no-key'));
  });

  it('동의와 키를 확인하지 못하면 AI를 막고, 다음에 다시 확인한다', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(ready('a'))
      .mockRejectedValueOnce(new Error('network'));
    const { state, resolver } = create(load);
    expect(await resolver.resolve()).toEqual(blocked('error'));
    expect(await resolver.resolve()).toEqual(ready('a'));
    state.time = 1001;
    expect(await resolver.resolve()).toEqual(blocked('error'));
  });
});
