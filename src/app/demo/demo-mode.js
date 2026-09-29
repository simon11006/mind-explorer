/*
 * 체험 모드 스위치.
 *
 * 체험 여부는 탭 단위(sessionStorage)로 기억하고, 페이지를 처음 읽을 때 한 번만 정한다.
 * 도중에 바꾸지 않는 이유: 실제 SDK로 만든 쿼리 객체가 가짜 DB로 흘러가는 식의 혼선을
 * 원천 차단하려는 것이다. 체험 시작/전환/종료는 모두 페이지를 다시 읽어서 한다.
 *
 * 체험 중에는 localStorage도 이 탭의 sessionStorage 안쪽으로 격리한다. 그래서
 *  - 체험하는 동안 실제 로그인 정보(currentUser 등)를 덮어쓰지 않고,
 *  - 탭을 닫으면 체험 흔적이 전부 사라진다.
 */

export const DEMO_ROLES = ['teacher', 'student'];

const ROLE_KEY = 'mte-demo-role';
const DB_KEY = 'mte-demo-db';
const LS_PREFIX = 'mte-demo-ls:';

function safeSession(win) {
  try { return win.sessionStorage; } catch (_) { return null; }
}

// URL의 ?demo=teacher|student를 sessionStorage로 옮기고 주소에서는 지운다.
export function readDemoRole(win = typeof window !== 'undefined' ? window : undefined) {
  if (!win) return null;
  const session = safeSession(win);
  if (!session) return null;
  try {
    const url = new URL(win.location.href);
    const fromUrl = url.searchParams.get('demo');
    if (fromUrl && DEMO_ROLES.includes(fromUrl)) {
      session.setItem(ROLE_KEY, fromUrl);
      url.searchParams.delete('demo');
      const query = url.searchParams.toString();
      win.history?.replaceState?.(null, '', url.pathname + (query ? `?${query}` : '') + url.hash);
      return fromUrl;
    }
  } catch (_) { /* 주소 해석 실패는 무시 */ }
  const saved = session.getItem(ROLE_KEY);
  return DEMO_ROLES.includes(saved) ? saved : null;
}

// 페이지를 읽는 순간 한 번 정해지고 바뀌지 않는다.
export const DEMO_ROLE = readDemoRole();

export function isDemoMode() {
  return DEMO_ROLE !== null;
}

export function getDemoRole() {
  return DEMO_ROLE;
}

// ── localStorage 격리 ──────────────────────────────────────────────────
// 실제 Storage처럼 동작해야 한다: getItem/setItem/key/length는 물론이고
// Object.keys(localStorage), localStorage.foo 접근까지(앱에 실제로 그런 코드가 있다).
export function createIsolatedStorage(backing, prefix = LS_PREFIX) {
  const ownKeys = () => {
    const keys = [];
    for (let i = 0; i < backing.length; i++) {
      const k = backing.key(i);
      if (k && k.startsWith(prefix)) keys.push(k.slice(prefix.length));
    }
    return keys;
  };
  const api = {
    getItem: (k) => backing.getItem(prefix + k),
    setItem: (k, v) => backing.setItem(prefix + k, String(v)),
    removeItem: (k) => backing.removeItem(prefix + k),
    clear: () => ownKeys().forEach((k) => backing.removeItem(prefix + k)),
    key: (i) => ownKeys()[i] ?? null,
  };
  return new Proxy(api, {
    get(target, prop) {
      if (prop === 'length') return ownKeys().length;
      if (prop in target) return target[prop];
      if (typeof prop === 'symbol') return undefined;
      const v = backing.getItem(prefix + prop);
      return v === null ? undefined : v;
    },
    set(target, prop, value) {
      if (prop in target) return false;
      backing.setItem(prefix + String(prop), String(value));
      return true;
    },
    deleteProperty(target, prop) {
      backing.removeItem(prefix + String(prop));
      return true;
    },
    has(target, prop) {
      return prop in target || backing.getItem(prefix + String(prop)) !== null;
    },
    ownKeys() {
      return ownKeys();
    },
    getOwnPropertyDescriptor(target, prop) {
      const v = backing.getItem(prefix + String(prop));
      if (v === null) return undefined;
      return { value: v, writable: true, enumerable: true, configurable: true };
    },
  });
}

export function installIsolatedLocalStorage(win = window) {
  const session = safeSession(win);
  if (!session) return false;
  const isolated = createIsolatedStorage(session);
  try {
    Object.defineProperty(win, 'localStorage', { configurable: true, get: () => isolated });
    return win.localStorage === isolated;
  } catch (_) {
    return false;
  }
}

// ── 가짜 DB 저장(탭 안에서 새로고침해도 체험 기록 유지) ─────────────────
export function loadDemoDb(win = window) {
  try { return safeSession(win)?.getItem(DB_KEY) || null; } catch (_) { return null; }
}

export function saveDemoDb(json, win = window) {
  try { safeSession(win)?.setItem(DB_KEY, json); return true; } catch (_) { return false; }
}

// ── 시작 / 전환 / 종료 ─────────────────────────────────────────────────
function clearDemoState(session, { keepDb = false } = {}) {
  const keys = [];
  for (let i = 0; i < session.length; i++) keys.push(session.key(i));
  for (const k of keys) {
    if (!k) continue;
    if (k.startsWith(LS_PREFIX)) session.removeItem(k);
    if (k === DB_KEY && !keepDb) session.removeItem(k);
  }
}

function reloadClean(win) {
  win.location.assign(win.location.pathname);
}

// 로그인 화면에서 체험 시작: 이전 체험 흔적을 지우고 새 가상 학급으로 시작한다.
export function startDemo(role, win = window) {
  if (!DEMO_ROLES.includes(role)) throw new Error(`알 수 없는 체험 역할: ${role}`);
  const session = safeSession(win);
  if (!session) return;
  clearDemoState(session);
  session.removeItem('currentSessionId');
  session.setItem(ROLE_KEY, role);
  reloadClean(win);
}

// 체험 도중 학생 ↔ 선생님 전환: 가상 학급 데이터는 그대로 두고(학생으로 남긴 기록을
// 선생님 화면에서 볼 수 있게) 로그인만 바꾼다.
export function switchDemoRole(role, win = window) {
  if (!DEMO_ROLES.includes(role)) throw new Error(`알 수 없는 체험 역할: ${role}`);
  const session = safeSession(win);
  if (!session) return;
  clearDemoState(session, { keepDb: true });
  session.removeItem('currentSessionId');
  session.setItem(ROLE_KEY, role);
  reloadClean(win);
}

// 체험 끝내기: 체험 흔적을 전부 지우고 원래 로그인 화면으로.
export function exitDemo(win = window) {
  const session = safeSession(win);
  if (session) {
    clearDemoState(session);
    session.removeItem(ROLE_KEY);
    session.removeItem('currentSessionId');
  }
  reloadClean(win);
}
