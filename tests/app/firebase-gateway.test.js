// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';

/*
 * src/app/firebase.js는 앱의 모든 Firestore 접근이 지나가는 단일 입구다.
 * 가장 중요한 약속 두 가지를 고정한다:
 *  1) 체험 모드에서는 실제 Firebase 앱을 초기화조차 하지 않는다(운영 DB 접근 0).
 *  2) 체험이 아니면 지금까지처럼 실제 SDK를 그대로 쓴다.
 * 그리고 클래식 코드가 쓰는 window.* 전역도 같은 입구를 가리켜야 한다(두 갈래가 어긋나면
 * 체험에서 한쪽만 운영 DB를 건드릴 수 있다).
 */

const sdk = vi.hoisted(() => ({
  initializeApp: vi.fn(() => ({ name: '[REAL]' })),
  getFirestore: vi.fn(() => ({ type: 'firestore', real: true })),
  getAuth: vi.fn(() => ({ real: true })),
  getStorage: vi.fn(() => ({ real: true })),
  getAnalytics: vi.fn(() => ({})),
  getDocs: vi.fn(),
}));

vi.mock('firebase/app', () => ({ initializeApp: sdk.initializeApp }));
vi.mock('firebase/analytics', () => ({ getAnalytics: sdk.getAnalytics }));
vi.mock('firebase/auth', () => ({ getAuth: sdk.getAuth }));
vi.mock('firebase/storage', () => ({
  getStorage: sdk.getStorage, ref: vi.fn(), uploadBytes: vi.fn(), getDownloadURL: vi.fn(), deleteObject: vi.fn(),
}));
vi.mock('firebase/firestore', () => {
  const names = ['collection', 'query', 'where', 'getDoc', 'onSnapshot', 'setDoc', 'addDoc', 'updateDoc', 'deleteDoc', 'doc',
    'writeBatch', 'increment', 'arrayUnion', 'orderBy', 'limit', 'startAfter', 'endBefore'];
  return { ...Object.fromEntries(names.map((n) => [n, vi.fn()])), getDocs: sdk.getDocs, getFirestore: sdk.getFirestore };
});

// 체험 모드는 window.localStorage를 격리 저장소로 바꿔 끼운다. 테스트끼리 오염되지 않게
// 파일이 처음 읽힐 때의 진짜 localStorage를 잡아 두고 매번 되돌린다.
// (이 환경의 jsdom localStorage는 제대로 동작하지 않아 메모리 저장소를 '진짜'로 깐다.)
const REAL_LOCAL = (() => {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
    key: (i) => [...map.keys()][i] ?? null,
    get length() { return map.size; },
  };
})();

beforeEach(() => {
  Object.defineProperty(window, 'localStorage', { configurable: true, get: () => REAL_LOCAL });
  REAL_LOCAL.clear();
  vi.resetModules();
  vi.clearAllMocks();
  window.sessionStorage.clear();
  delete window.__MTE_DEMO__;
  window.history.replaceState(null, '', '/');
});

describe('일반 모드', () => {
  it('실제 Firebase를 초기화하고 실제 SDK 함수를 내보낸다', async () => {
    const fb = await import('../../src/app/firebase.js');
    expect(sdk.initializeApp).toHaveBeenCalledTimes(1);
    expect(fb.db.real).toBe(true);
    expect(fb.getDocs).toBe(sdk.getDocs);
    expect(fb.isDemoFirestore).toBe(false);
  });
});

describe('체험 모드', () => {
  it('실제 Firebase 앱을 초기화하지 않고 가짜 DB를 내보낸다', async () => {
    window.sessionStorage.setItem('mte-demo-role', 'teacher');
    const fb = await import('../../src/app/firebase.js');
    expect(sdk.initializeApp).not.toHaveBeenCalled();
    expect(sdk.getFirestore).not.toHaveBeenCalled();
    expect(fb.app).toBeNull();
    expect(fb.db.__fake).toBe(true);
    expect(fb.getDocs).toBe(window.__MTE_DEMO__.firestore.getDocs);
    expect(fb.onSnapshot).toBe(window.__MTE_DEMO__.firestore.onSnapshot);
  });

  it('?demo=student 주소로 들어와도 체험 모드가 된다', async () => {
    window.history.replaceState(null, '', '/?demo=student');
    const fb = await import('../../src/app/firebase.js');
    expect(fb.isDemoFirestore).toBe(true);
    expect(window.location.search).toBe('');
  });

  it('클래식 코드가 쓰는 window.* 전역도 같은 가짜 DB를 가리킨다', async () => {
    window.sessionStorage.setItem('mte-demo-role', 'teacher');
    await import('../../src/app/firebase-bootstrap.js');
    const fake = window.__MTE_DEMO__.firestore;
    expect(window.db).toBe(fake.db);
    expect(window.getDocs).toBe(fake.getDocs);
    expect(window.updateDoc).toBe(fake.updateDoc);
    expect(sdk.initializeApp).not.toHaveBeenCalled();
  });

  it('체험 중 localStorage는 격리돼 실제 저장소(실제 로그인 정보)를 건드리지 않는다', async () => {
    const realLocal = REAL_LOCAL;
    realLocal.setItem('currentUser', '{"name":"실제 선생님"}');
    window.sessionStorage.setItem('mte-demo-role', 'teacher');
    await import('../../src/app/firebase.js');

    expect(window.localStorage).not.toBe(realLocal);
    expect(window.localStorage.getItem('currentUser')).toBeNull(); // 체험은 실제 로그인을 못 본다
    window.localStorage.setItem('currentUser', '{"name":"김하늘"}');

    expect(window.sessionStorage.getItem('mte-demo-ls:currentUser')).toBe('{"name":"김하늘"}');
    expect(realLocal.getItem('currentUser')).toBe('{"name":"실제 선생님"}'); // 실제 값은 그대로
  });

  it('가상 학급이 준비돼 있다', async () => {
    window.sessionStorage.setItem('mte-demo-role', 'student');
    const fb = await import('../../src/app/firebase.js');
    const snap = await fb.getDocs(fb.query(fb.collection(fb.db, 'students'), fb.where('school', '==', '처인초등학교')));
    expect(snap.size).toBe(20);
  });
});
