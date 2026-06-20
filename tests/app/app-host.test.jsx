import { describe, expect, it, vi } from 'vitest';
import { createAppHostSnapshot, installAppHostStateBridge } from '../../src/app/app-host.jsx';

describe('createAppHostSnapshot', () => {
  it('combines router and AppState into a React-owned snapshot', () => {
    const appState = {
      currentScreen: 'login-screen',
      previousScreen: null,
      currentModule: 'emotion',
      currentUser: { name: '학생' },
      userType: 'student',
    };
    const router = {
      getState: () => ({
        currentScreen: 'emotion-module',
        previousScreen: 'student-dashboard',
      }),
    };

    expect(createAppHostSnapshot({ appState, router })).toEqual({
      currentScreen: 'emotion-module',
      previousScreen: 'student-dashboard',
      currentModule: 'emotion',
      userType: 'student',
      isAuthenticated: true,
    });
  });

  it('falls back to login state without globals', () => {
    expect(createAppHostSnapshot({ appState: null, router: null })).toEqual({
      currentScreen: 'login-screen',
      previousScreen: null,
      currentModule: null,
      userType: null,
      isAuthenticated: false,
    });
  });
});

describe('installAppHostStateBridge', () => {
  it('updates when the router emits a route event', async () => {
    const listeners = {};
    const snapshots = [];
    const windowRef = {
      AppState: { currentScreen: 'login-screen', previousScreen: null, currentUser: null },
      MaumRouter: {
        getState: () => ({ currentScreen: windowRef.AppState.currentScreen, previousScreen: windowRef.AppState.previousScreen }),
      },
      addEventListener: vi.fn((eventName, handler) => {
        listeners[eventName] = handler;
      }),
      removeEventListener: vi.fn(),
    };

    const cleanup = installAppHostStateBridge({
      windowRef,
      onChange: (snapshot) => snapshots.push(snapshot),
    });

    windowRef.AppState.previousScreen = 'login-screen';
    windowRef.AppState.currentScreen = 'student-dashboard';
    listeners['maum:route-after-change']();

    expect(snapshots.at(-1).currentScreen).toBe('student-dashboard');
    expect(windowRef.MaumReactAppHost.getSnapshot().currentScreen).toBe('student-dashboard');
    cleanup();
    expect(windowRef.removeEventListener).toHaveBeenCalledWith('maum:route-after-change', expect.any(Function));
  });
});
