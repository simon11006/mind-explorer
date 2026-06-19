import { describe, expect, it, vi } from 'vitest';
import { installLegacyInitFallback } from '../../src/app/legacy-init-fallback.js';

function createWindowRef({ appState, initApp = vi.fn() } = {}) {
  const listeners = {};
  return {
    AppState: appState,
    initApp,
    addEventListener: vi.fn((eventName, callback) => {
      listeners[eventName] = callback;
    }),
    emit(eventName) {
      listeners[eventName]?.();
    },
  };
}

describe('installLegacyInitFallback', () => {
  it('calls initApp after load when no screen has been initialized', () => {
    const initApp = vi.fn();
    const windowRef = createWindowRef({ appState: null, initApp });
    const schedule = vi.fn((callback) => callback());

    expect(installLegacyInitFallback({ windowRef, schedule })).toBe(true);
    windowRef.emit('load');

    expect(schedule).toHaveBeenCalledWith(expect.any(Function), 1000);
    expect(initApp).toHaveBeenCalledTimes(1);
  });

  it('does not call initApp when AppState already has a current screen', () => {
    const initApp = vi.fn();
    const windowRef = createWindowRef({
      appState: { currentScreen: 'login-screen' },
      initApp,
    });

    installLegacyInitFallback({
      windowRef,
      schedule: (callback) => callback(),
    });
    windowRef.emit('load');

    expect(initApp).not.toHaveBeenCalled();
  });

  it('uses the configured delay and safely skips missing initApp', () => {
    const windowRef = createWindowRef({ appState: {} });
    delete windowRef.initApp;
    const schedule = vi.fn();

    expect(installLegacyInitFallback({ windowRef, delayMs: 250, schedule })).toBe(true);
    windowRef.emit('load');

    expect(schedule).toHaveBeenCalledWith(expect.any(Function), 250);
    expect(() => schedule.mock.calls[0][0]()).not.toThrow();
  });
});
