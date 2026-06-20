import React, { createContext, useContext, useEffect, useState } from 'react';

export function createWindowStateSnapshot(windowRef = window) {
  const appState = windowRef?.AppState;
  const router = windowRef?.MaumRouter;
  const routeState = typeof router?.getState === 'function' ? router.getState() : {};
  const currentUser = appState?.currentUser || null;

  return {
    currentScreen: routeState.currentScreen || appState?.currentScreen || 'login-screen',
    previousScreen: routeState.previousScreen || appState?.previousScreen || null,
    currentModule: appState?.currentModule || null,
    userType: appState?.userType || null,
    isAuthenticated: Boolean(currentUser),
    currentUser,
  };
}

const AppStateContext = createContext(null);

export function AppStateProvider({ children, windowRef = typeof window !== 'undefined' ? window : null }) {
  const [state, setState] = useState(() => createWindowStateSnapshot(windowRef));

  useEffect(() => {
    if (!windowRef || typeof windowRef.addEventListener !== 'function') return undefined;

    const sync = () => setState(createWindowStateSnapshot(windowRef));
    windowRef.addEventListener('maum:app-state-change', sync);
    windowRef.addEventListener('maum:route-after-change', sync);

    return () => {
      windowRef.removeEventListener('maum:app-state-change', sync);
      windowRef.removeEventListener('maum:route-after-change', sync);
    };
  }, [windowRef]);

  return React.createElement(AppStateContext.Provider, { value: state }, children);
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

export function useWindowAppState(windowRef = typeof window !== 'undefined' ? window : null) {
  const [state, setState] = useState(() => createWindowStateSnapshot(windowRef));

  useEffect(() => {
    if (!windowRef || typeof windowRef.addEventListener !== 'function') return undefined;

    const sync = () => setState(createWindowStateSnapshot(windowRef));
    windowRef.addEventListener('maum:app-state-change', sync);
    windowRef.addEventListener('maum:route-after-change', sync);

    return () => {
      windowRef.removeEventListener('maum:app-state-change', sync);
      windowRef.removeEventListener('maum:route-after-change', sync);
    };
  }, [windowRef]);

  return state;
}
