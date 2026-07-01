// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { initRouter, getScreenIdFromHash, syncUrlHash, navigate } from '../../src/app/router.js';

function resetHash() {
  window.history.pushState(null, '', '#login-screen');
}

describe('router.getScreenIdFromHash', () => {
  it('strips the leading # from a hash', () => {
    expect(getScreenIdFromHash('#student-dashboard')).toBe('student-dashboard');
  });

  it('falls back to login-screen when hash is empty', () => {
    expect(getScreenIdFromHash('')).toBe('login-screen');
    expect(getScreenIdFromHash('#')).toBe('login-screen');
  });

  it('reads window.location.hash when no argument is given', () => {
    window.history.pushState(null, '', '#teacher-dashboard');
    expect(getScreenIdFromHash()).toBe('teacher-dashboard');
    resetHash();
  });
});

describe('router.syncUrlHash', () => {
  beforeEach(resetHash);

  it('updates the URL hash to match the given screen id', () => {
    syncUrlHash('student-profile');
    expect(window.location.hash).toBe('#student-profile');
  });

  it('is a no-op when the hash already matches (idempotent)', () => {
    syncUrlHash('student-profile');
    const pushStateSpy = vi.spyOn(window.history, 'pushState');
    syncUrlHash('student-profile');
    expect(pushStateSpy).not.toHaveBeenCalled();
    pushStateSpy.mockRestore();
  });
});

describe('router.navigate', () => {
  beforeEach(resetHash);

  it('syncs the hash and invokes the renderer registered via initRouter', () => {
    const onRender = vi.fn();
    initRouter({ onRender, getCurrentScreenId: () => 'login-screen' });

    navigate('student-dashboard');

    expect(window.location.hash).toBe('#student-dashboard');
    expect(onRender).toHaveBeenCalledWith('student-dashboard');
  });

  it('does nothing when called without a screen id', () => {
    const onRender = vi.fn();
    initRouter({ onRender, getCurrentScreenId: () => 'login-screen' });

    navigate();

    expect(onRender).not.toHaveBeenCalled();
  });
});

describe('router popstate handling', () => {
  beforeEach(resetHash);

  it('re-renders when the browser back/forward hash differs from the current screen', () => {
    const onRender = vi.fn();
    let currentScreen = 'login-screen';
    initRouter({ onRender, getCurrentScreenId: () => currentScreen });

    window.history.pushState(null, '', '#student-dashboard');
    window.dispatchEvent(new Event('popstate'));

    expect(onRender).toHaveBeenCalledWith('student-dashboard');
  });

  it('does not re-render when the hash already matches the current screen', () => {
    const onRender = vi.fn();
    initRouter({ onRender, getCurrentScreenId: () => 'student-dashboard' });

    window.history.pushState(null, '', '#student-dashboard');
    window.dispatchEvent(new Event('popstate'));

    expect(onRender).not.toHaveBeenCalled();
  });
});
