// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/app/app-classic.js', () => ({
  AppState: { currentScreen: 'login-screen', currentUser: null, userType: null },
}));

import { createAppHostSnapshot, installAppHostStateBridge } from '../../src/app/app-host.jsx';

describe('createAppHostSnapshot', () => {
  it('builds snapshot from AppState', () => {
    const appState = {
      currentScreen: 'emotion-module',
      previousScreen: 'student-dashboard',
      currentModule: 'emotion',
      currentUser: { name: '학생' },
      userType: 'student',
    };

    expect(createAppHostSnapshot({ appState })).toEqual({
      currentScreen: 'emotion-module',
      previousScreen: 'student-dashboard',
      currentModule: 'emotion',
      userType: 'student',
      isAuthenticated: true,
    });
  });

  it('falls back to login state without globals', () => {
    expect(createAppHostSnapshot({ appState: null })).toEqual({
      currentScreen: 'login-screen',
      previousScreen: null,
      currentModule: null,
      userType: null,
      isAuthenticated: false,
    });
  });
});

describe('installAppHostStateBridge', () => {
  it('updates when app-state-change is emitted', async () => {
    const listeners = {};
    const snapshots = [];
    const windowRef = {
      AppState: { currentScreen: 'login-screen', previousScreen: null, currentUser: null },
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
    listeners['maum:app-state-change']();

    expect(snapshots.at(-1).currentScreen).toBe('student-dashboard');
    expect(windowRef.MaumReactAppHost.getSnapshot().currentScreen).toBe('student-dashboard');
    cleanup();
    expect(windowRef.removeEventListener).toHaveBeenCalledWith('maum:app-state-change', expect.any(Function));
  });
});
