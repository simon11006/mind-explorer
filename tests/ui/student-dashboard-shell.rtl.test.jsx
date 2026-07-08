// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent } from '@testing-library/react';

vi.mock('../../src/app/AppStateContext.jsx', () => ({
  useAppState: () => ({
    currentUser: { grade: '4', class: '3', number: '7', school: 'B초', name: '이서연' },
  }),
}));

// StudentDashboardShell의 kfd 카드 클릭 핸들러는 window.setAppScreenState(never existed in
// production — always undefined) 대신, app-classic.js가 export하는 실제 AppState 싱글턴을
// 직접 import해 setAppScreenState+notifyAppStateChange의 동작을 로컬로 재현한다
// (app-classic.js는 클래식 래칫으로 export 추가가 금지되어 있어 로컬 복제만 가능).
const mockAppState = vi.hoisted(() => ({
  currentScreen: 'student-dashboard',
  previousScreen: null,
  currentModule: null,
  userType: 'student',
  currentUser: null,
}));
vi.mock('../../src/app/app-classic.js', () => ({
  AppState: mockAppState,
}));

import { StudentDashboardShell } from '../../src/ui/student-shell/StudentDashboardShell.jsx';

afterEach(cleanup);

describe('StudentDashboardShell (RTL)', () => {
  it('renders student header with greeting', () => {
    const { container } = render(<StudentDashboardShell />);
    expect(container.querySelector('.app-shell__student-header')).toBeTruthy();
    const greeting = container.querySelector('#dashboard-greeting');
    expect(greeting).toBeTruthy();
    expect(greeting.textContent).toContain('이서연');
  });

  it('renders student info with grade and class', () => {
    const { container } = render(<StudentDashboardShell />);
    const info = container.querySelector('#student-info');
    expect(info).toBeTruthy();
    expect(info.textContent).toContain('4학년 3반 7번');
  });

  it('renders modules grid', () => {
    const { container } = render(<StudentDashboardShell />);
    const grid = container.querySelector('.modules-grid');
    expect(grid).toBeTruthy();
    expect(grid.dataset.reactRendered).toBe('true');
  });

  it('renders multiple module cards', () => {
    const { container } = render(<StudentDashboardShell />);
    const cards = container.querySelectorAll('.module-card');
    expect(cards.length).toBeGreaterThan(3);
  });

  it('renders 감정 학습하기 module card', () => {
    const { container } = render(<StudentDashboardShell />);
    expect(container.textContent).toContain('감정 학습하기');
  });

  it('renders dashboard footer with 내 기록 보기 button', () => {
    const { container } = render(<StudentDashboardShell />);
    expect(container.querySelector('#student-profile-btn')).toBeTruthy();
  });

  it('renders logout button', () => {
    const { container } = render(<StudentDashboardShell />);
    expect(container.querySelector('#student-dashboard-logout-btn')).toBeTruthy();
  });

  it('renders module cards with data-module attribute', () => {
    const { container } = render(<StudentDashboardShell />);
    const cards = container.querySelectorAll('[data-module]');
    expect(cards.length).toBeGreaterThan(0);
  });

  describe('kfd module card click', () => {
    beforeEach(() => {
      window.isModuleOpening = false;
      window.isTeacherViewMode = undefined;
      mockAppState.currentScreen = 'student-dashboard';
      mockAppState.previousScreen = null;
      mockAppState.currentModule = null;
      window.openModule = vi.fn();
      window.scrollTo = vi.fn();
      // Stub rAF so the deferred re-scroll step doesn't fire after test cleanup
      // (jsdom would otherwise invoke the real rAF callback asynchronously,
      // once window.scrollTo has already been deleted below, causing an
      // unhandled exception). We don't assert on this call.
      window.requestAnimationFrame = vi.fn();
      // #kfd-module needs to exist in the document for the generic show-step to find it
      const el = document.createElement('div');
      el.id = 'kfd-module';
      el.classList.add('hidden', 'module-screen');
      document.body.appendChild(el);
    });

    afterEach(() => {
      document.getElementById('kfd-module')?.remove();
      delete window.isModuleOpening;
      delete window.isTeacherViewMode;
      delete window.openModule;
      delete window.scrollTo;
      delete window.requestAnimationFrame;
    });

    it('does NOT call window.openModule for the kfd card, updates the real AppState singleton, and shows #kfd-module directly', () => {
      const { container } = render(<StudentDashboardShell />);
      const kfdCard = container.querySelector('[data-module="kfd"]');
      expect(kfdCard).toBeTruthy();

      const eventSpy = vi.fn();
      window.addEventListener('maum:app-state-change', eventSpy);

      fireEvent.click(kfdCard);

      expect(window.openModule).not.toHaveBeenCalled();

      // window.setAppScreenState never existed in production — the real mechanism is
      // app-classic.js's exported AppState singleton, mutated directly, plus the
      // maum:app-state-change CustomEvent (replicating setAppScreenState+notifyAppStateChange).
      expect(mockAppState.currentScreen).toBe('kfd-module');
      expect(mockAppState.previousScreen).toBe('student-dashboard');
      expect(mockAppState.currentModule).toBe('kfd');
      expect(eventSpy).toHaveBeenCalledTimes(1);
      expect(eventSpy.mock.calls[0][0].detail).toMatchObject({
        reason: 'screen-state',
        currentScreen: 'kfd-module',
        previousScreen: 'student-dashboard',
        currentModule: 'kfd',
      });

      window.removeEventListener('maum:app-state-change', eventSpy);

      const target = document.getElementById('kfd-module');
      expect(target.classList.contains('hidden')).toBe(false);
      expect(target.style.display).toBe('block');
      expect(window.isModuleOpening).toBe(false);
    });

    it('still calls window.openModule for a non-kfd card (e.g. sct)', () => {
      const { container } = render(<StudentDashboardShell />);
      const sctCard = container.querySelector('[data-module="sct"]');
      expect(sctCard).toBeTruthy();

      fireEvent.click(sctCard);

      expect(window.openModule).toHaveBeenCalledWith('sct');
    });
  });
});
