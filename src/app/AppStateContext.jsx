import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState } from './app-classic.js';
import { createAppStateSnapshot } from './app-state.js';

// state는 app.js가 export하는 실제 AppState 싱글턴(기본값). window.AppState는 이미 존재하지
// 않으므로(Phase 5-10에서 전 파일이 직접 import로 전환) 더 이상 window를 거치지 않는다.
// classic 코드는 여전히 AppState.xxx = ... 로 직접 변경하고 notifyAppStateChange()를
// 호출하며(app.js), 이 Provider는 그 이벤트를 구독해 같은 싱글턴에서 새 스냅샷을 읽는다.
export function createAppStateContextSnapshot(state = AppState) {
  return {
    ...createAppStateSnapshot(state),
    currentUser: state?.currentUser || null,
  };
}

const AppStateContext = createContext(null);

export function AppStateProvider({ children, state = AppState, windowRef = typeof window !== 'undefined' ? window : null }) {
  const [snapshot, setSnapshot] = useState(() => createAppStateContextSnapshot(state));

  useEffect(() => {
    if (!windowRef || typeof windowRef.addEventListener !== 'function') return undefined;

    const sync = () => setSnapshot(createAppStateContextSnapshot(state));
    windowRef.addEventListener('maum:app-state-change', sync);

    return () => {
      windowRef.removeEventListener('maum:app-state-change', sync);
    };
  }, [windowRef, state]);

  return React.createElement(AppStateContext.Provider, { value: snapshot }, children);
}

const EMPTY_STATE = {
  currentScreen: 'login-screen',
  previousScreen: null,
  currentModule: null,
  userType: null,
  isAuthenticated: false,
  currentUser: null,
};

export function useAppState() {
  return useContext(AppStateContext) ?? EMPTY_STATE;
}

export function useCurrentUser() {
  return useAppState().currentUser;
}

export function useCurrentScreen() {
  return useAppState().currentScreen;
}

export function useUserType() {
  return useAppState().userType;
}

export function useIsAuthenticated() {
  return useAppState().isAuthenticated;
}
