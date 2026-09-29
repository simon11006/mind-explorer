// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import {
  createIsolatedStorage, readDemoRole, startDemo, switchDemoRole, exitDemo,
} from '../../src/app/demo/demo-mode.js';

// 메모리 Storage (jsdom의 sessionStorage 대신 매 테스트 새로 만든다)
function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    key: (i) => [...map.keys()][i] ?? null,
    get length() { return map.size; },
    _map: map,
  };
}

function fakeWindow(href = 'http://localhost/') {
  const win = {
    sessionStorage: memoryStorage(),
    location: { href, pathname: new URL(href).pathname, assign(url) { win.assigned = url; } },
    history: { replaceState(_, __, url) { win.replaced = url; } },
  };
  return win;
}

describe('localStorage 격리', () => {
  let backing;
  let storage;
  beforeEach(() => { backing = memoryStorage(); storage = createIsolatedStorage(backing, 'demo:'); });

  it('읽고 쓴 값은 접두어가 붙은 채 백킹에만 저장된다', () => {
    storage.setItem('currentUser', '{"name":"체험"}');
    expect(storage.getItem('currentUser')).toBe('{"name":"체험"}');
    expect(backing.getItem('demo:currentUser')).toBe('{"name":"체험"}');
    expect(backing.getItem('currentUser')).toBeNull();
  });

  it('백킹의 다른 키(실제 세션 키 등)는 보이지 않는다', () => {
    backing.setItem('mte-demo-role', 'teacher');
    storage.setItem('a', '1');
    expect(storage.length).toBe(1);
    expect(storage.key(0)).toBe('a');
    expect(storage.getItem('mte-demo-role')).toBeNull();
  });

  it('Object.keys(localStorage)와 localStorage.foo 접근을 지원한다 (앱에 실제로 있는 사용법)', () => {
    storage.setItem('report_1', 'x');
    storage.setItem('report_2', 'y');
    expect(Object.keys(storage).sort()).toEqual(['report_1', 'report_2']);
    expect(storage.report_1).toBe('x');
    storage.extra = 'z';
    expect(storage.getItem('extra')).toBe('z');
    delete storage.extra;
    expect(storage.getItem('extra')).toBeNull();
  });

  it('clear는 체험 키만 지운다', () => {
    backing.setItem('keep-me', '1');
    storage.setItem('a', '1');
    storage.clear();
    expect(storage.length).toBe(0);
    expect(backing.getItem('keep-me')).toBe('1');
  });
});

describe('체험 여부 판단', () => {
  it('?demo=teacher를 탭 저장소로 옮기고 주소에서는 지운다', () => {
    const win = fakeWindow('http://localhost/?demo=teacher#login-screen');
    expect(readDemoRole(win)).toBe('teacher');
    expect(win.sessionStorage.getItem('mte-demo-role')).toBe('teacher');
    expect(win.replaced).toBe('/#login-screen');
  });

  it('알 수 없는 역할은 무시한다', () => {
    const win = fakeWindow('http://localhost/?demo=admin');
    expect(readDemoRole(win)).toBeNull();
  });

  it('주소에 없으면 탭 저장소의 값을 쓴다(체험 중 새로고침)', () => {
    const win = fakeWindow();
    win.sessionStorage.setItem('mte-demo-role', 'student');
    expect(readDemoRole(win)).toBe('student');
  });
});

describe('체험 시작 / 전환 / 끝내기', () => {
  it('시작은 이전 체험 기록을 지우고 새로 연다', () => {
    const win = fakeWindow();
    win.sessionStorage.setItem('mte-demo-db', '{"old":{}}');
    win.sessionStorage.setItem('mte-demo-ls:currentUser', 'old');
    startDemo('teacher', win);
    expect(win.sessionStorage.getItem('mte-demo-db')).toBeNull();
    expect(win.sessionStorage.getItem('mte-demo-ls:currentUser')).toBeNull();
    expect(win.sessionStorage.getItem('mte-demo-role')).toBe('teacher');
    expect(win.assigned).toBe('/');
  });

  it('역할 전환은 가상 학급 데이터를 그대로 두고 로그인만 바꾼다', () => {
    const win = fakeWindow();
    win.sessionStorage.setItem('mte-demo-role', 'student');
    win.sessionStorage.setItem('mte-demo-db', '{"emotions":{}}');
    win.sessionStorage.setItem('mte-demo-ls:currentUser', 'student');
    switchDemoRole('teacher', win);
    expect(win.sessionStorage.getItem('mte-demo-db')).toBe('{"emotions":{}}');
    expect(win.sessionStorage.getItem('mte-demo-ls:currentUser')).toBeNull();
    expect(win.sessionStorage.getItem('mte-demo-role')).toBe('teacher');
  });

  it('끝내기는 체험 흔적을 모두 지운다', () => {
    const win = fakeWindow();
    win.sessionStorage.setItem('mte-demo-role', 'teacher');
    win.sessionStorage.setItem('mte-demo-db', '{}');
    win.sessionStorage.setItem('mte-demo-ls:currentUser', 'x');
    win.sessionStorage.setItem('unrelated', 'keep');
    exitDemo(win);
    expect(win.sessionStorage.getItem('mte-demo-role')).toBeNull();
    expect(win.sessionStorage.getItem('mte-demo-db')).toBeNull();
    expect(win.sessionStorage.getItem('mte-demo-ls:currentUser')).toBeNull();
    expect(win.sessionStorage.getItem('unrelated')).toBe('keep');
  });

  it('알 수 없는 역할로는 시작할 수 없다', () => {
    expect(() => startDemo('admin', fakeWindow())).toThrow();
  });
});
