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

  it('covers the student dashboard to module and back navigation flow', () => {
    const appState = { currentScreen: 'login-screen', previousScreen: null };
    const legacyShowScreen = vi.fn((screenId) => {
      appState.previousScreen = appState.currentScreen;
      appState.currentScreen = screenId;
    });
    const windowRef = {
      AppState: appState,
      showScreen: legacyShowScreen,
      dispatchEvent: vi.fn(),
    };

    const router = installAppRouterBridge({ windowRef, appState });

    expect(windowRef.navigateToScreen('student-dashboard')).toBe(true);
    expect(windowRef.navigateToScreen('emotion-module')).toBe(true);
    expect(windowRef.navigateToScreen('student-dashboard')).toBe(true);

    expect(legacyShowScreen).toHaveBeenCalledTimes(3);
    expect(legacyShowScreen.mock.calls.map(([screenId]) => screenId)).toEqual([
      'student-dashboard',
      'emotion-module',
      'student-dashboard',
    ]);
    expect(router.getState()).toEqual({
      currentScreen: 'student-dashboard',
      previousScreen: 'emotion-module',
    });
  });

  it('covers the teacher dashboard detail and back navigation flow', () => {
    const appState = { currentScreen: 'login-screen', previousScreen: null };
    const legacyShowScreen = vi.fn((screenId) => {
      appState.previousScreen = appState.currentScreen;
      appState.currentScreen = screenId;
    });
    const events = [];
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

    expect(windowRef.showScreen('teacher-dashboard')).toBe(true);
    expect(windowRef.navigateToScreen('student-detail')).toBe(true);
    expect(windowRef.navigateToScreen('teacher-dashboard')).toBe(true);

    expect(router.getState()).toEqual({
      currentScreen: 'teacher-dashboard',
      previousScreen: 'student-detail',
    });
    expect(events.filter((event) => event.type === 'maum:route-after-change')).toHaveLength(3);
    expect(events.at(-1).detail).toEqual({
      currentScreen: 'teacher-dashboard',
      previousScreen: 'student-detail',
      requestedScreen: 'teacher-dashboard',
    });
  });

  it('keeps legacy showScreen as a supported route entry point', () => {
    const appState = { currentScreen: 'login-screen', previousScreen: null };
    const legacyShowScreen = vi.fn((screenId) => {
      appState.previousScreen = appState.currentScreen;
      appState.currentScreen = screenId;
    });
    const windowRef = {
      AppState: appState,
      showScreen: legacyShowScreen,
      dispatchEvent: vi.fn(),
    };

    const router = installAppRouterBridge({ windowRef, appState });

    expect(windowRef.showScreen('student-dashboard')).toBe(true);
    expect(legacyShowScreen).toHaveBeenCalledWith('student-dashboard');
    expect(router.getState().currentScreen).toBe('student-dashboard');
  });
});
