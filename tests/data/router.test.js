import { describe, it, expect, vi } from 'vitest';
import { createRouteState, installAppRouterBridge } from '../../src/app/router.js';

describe('createRouteState', () => {
  it('tracks current and previous screens', () => {
    const routeState = createRouteState('login-screen');

    expect(routeState.snapshot()).toEqual({
      currentScreen: 'login-screen',
      previousScreen: null,
    });

    expect(routeState.transitionTo('student-dashboard')).toBe(true);
    expect(routeState.snapshot()).toEqual({
      currentScreen: 'student-dashboard',
      previousScreen: 'login-screen',
    });
  });

  it('rejects empty transitions', () => {
    const routeState = createRouteState('login-screen');

    expect(routeState.transitionTo('')).toBe(false);
    expect(routeState.snapshot()).toEqual({
      currentScreen: 'login-screen',
      previousScreen: null,
    });
  });
});

describe('installAppRouterBridge', () => {
  it('wraps legacy showScreen while preserving AppState updates', () => {
    const appState = { currentScreen: 'login-screen', previousScreen: null };
    const events = [];
    const legacyShowScreen = vi.fn((screenId) => {
      appState.previousScreen = appState.currentScreen;
      appState.currentScreen = screenId;
    });
    const FakeCustomEvent = function FakeCustomEvent(type, init) {
      this.type = type;
      this.detail = init?.detail;
    };
    const windowRef = {
      AppState: appState,
      showScreen: legacyShowScreen,
      CustomEvent: FakeCustomEvent,
      dispatchEvent: vi.fn((event) => events.push(event)),
    };

    const router = installAppRouterBridge({ windowRef, appState });
    const result = windowRef.showScreen('teacher-dashboard');

    expect(result).toBe(true);
    expect(legacyShowScreen).toHaveBeenCalledWith('teacher-dashboard');
    expect(router.getState()).toEqual({
      currentScreen: 'teacher-dashboard',
      previousScreen: 'login-screen',
    });
    expect(events.map((event) => event.type)).toEqual([
      'maum:route-before-change',
      'maum:route-after-change',
    ]);
    expect(windowRef.navigateToScreen('student-dashboard')).toBe(true);
    expect(router.getState().currentScreen).toBe('student-dashboard');
  });

  it('can navigate without the legacy renderer for future React routes', () => {
    const appState = { currentScreen: 'login-screen', previousScreen: null };
    const windowRef = {
      AppState: appState,
      dispatchEvent: vi.fn(),
    };

    const router = installAppRouterBridge({ windowRef, appState });
    expect(router.navigate('student-dashboard', { skipLegacy: true })).toBe(true);

    expect(appState).toEqual({
      currentScreen: 'student-dashboard',
      previousScreen: 'login-screen',
    });
    expect(router.getState()).toEqual({
      currentScreen: 'student-dashboard',
      previousScreen: 'login-screen',
    });
  });

  it('syncs when legacy code updates AppState directly', () => {
    const appState = { currentScreen: 'login-screen', previousScreen: null };
    const windowRef = {
      AppState: appState,
      dispatchEvent: vi.fn(),
    };

    const router = installAppRouterBridge({ windowRef, appState });
    appState.previousScreen = 'login-screen';
    appState.currentScreen = 'student-profile';

    expect(router.syncFromAppState()).toBe(true);
    expect(router.getState()).toEqual({
      currentScreen: 'student-profile',
      previousScreen: 'login-screen',
    });
  });
});
