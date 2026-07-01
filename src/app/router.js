// 최소 실제 라우터 (Phase 13a) — URL(hash) ↔ 화면 전환의 "소유자".
//
// app.js의 showScreen()은 여전히 DOM 토글/초기화 로직을 그대로 갖고 있다(동작 불변).
// 다만 URL 갱신 책임은 이 모듈로 옮겨졌고, app.js는 initRouter()로 "화면을 실제로
// 그리는 함수"(showScreen)와 "현재 화면이 뭔지 물어보는 함수"(AppState.currentScreen 접근)를
// 주입한다 — router.js는 app.js를 import하지 않으므로 순환 의존성이 없다.
//
// navigateToScreen(screenId)는 이제 navigate()를 통해 라우터에 위임한다(기존: 반대 방향으로
// showScreen을 직접 호출). 기존의 41개 showScreen(...) 직접 호출자는 전혀 건드리지 않았다 —
// showScreen 내부에서 URL 동기화만 이 모듈의 syncUrlHash()로 위임했을 뿐, 시그니처/동작은 동일.

let renderScreen = null;
let getCurrentScreenId = () => null;

export function initRouter({ onRender, getCurrentScreenId: getCurrentScreenIdFn } = {}) {
  if (typeof onRender === 'function') {
    renderScreen = onRender;
  }
  if (typeof getCurrentScreenIdFn === 'function') {
    getCurrentScreenId = getCurrentScreenIdFn;
  }
}

export function getScreenIdFromHash(hash = (typeof window !== 'undefined' ? window.location.hash : '')) {
  return (hash || '').replace(/^#/, '') || 'login-screen';
}

// showScreen()이 기존과 동일하게 호출하는 순수 URL 동기화 헬퍼(동작 불변, 위치만 이동).
export function syncUrlHash(screenId) {
  if (typeof window === 'undefined' || !window.history || !window.location) return;
  const hash = '#' + screenId;
  if (window.location.hash !== hash) {
    window.history.pushState(null, '', hash);
  }
}

// 명시적 네비게이션(예: navigateToScreen) — 라우터가 URL을 갱신하고, 등록된 렌더러를 호출한다.
export function navigate(screenId) {
  if (!screenId) return;
  syncUrlHash(screenId);
  if (typeof renderScreen === 'function') {
    renderScreen(screenId);
  }
}

function handlePopState() {
  const screenId = getScreenIdFromHash();
  if (screenId !== getCurrentScreenId()) {
    if (typeof renderScreen === 'function') {
      renderScreen(screenId);
    }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', handlePopState);
}
