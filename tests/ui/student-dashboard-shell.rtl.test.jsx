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

// Firestore 접근 훅은 통째로 모킹(파생 계산 결과만 주입) — jsdom에서 실제 firebase 초기화 방지.
vi.mock('../../src/ui/student-home/useStudentHomeData.js', () => ({
  useStudentHomeData: vi.fn(() => ({
    loading: false,
    error: '',
    data: {
      todayYmd: '2026-07-10',
      xp: { totalXp: 120, breakdown: {} },
      levelInfo: { level: 3, title: '마음 발견가', icon: '🔍', totalXp: 120, xpInLevel: 20, xpForNext: 80, xpToNext: 60, progressPercent: 25 },
      streak: 2,
      dailyQuests: [
        { id: 'emotion-today', moduleId: 'emotion', icon: '🧭', title: '오늘 마음 기록하기', description: '', xp: 10, done: false },
      ],
      missionItems: [],
      todayEmotion: null,
      counseling: null,
      stats: { emotionDays: 5, testCount: 2, badgeCount: 1 },
    },
    refetch: () => {},
  })),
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
      // render()의 useEffect(installKfdOpenModuleGuard)가 window.openModule을 감싼 래퍼로
      // 교체하므로, "호출되지 않았다"를 검증하려면 render 이전에 원본 스파이 참조를
      // 붙잡아 둬야 한다(render 이후 window.openModule은 더 이상 이 스파이 자체가 아니다).
      const originalOpenModuleSpy = window.openModule;
      const { container } = render(<StudentDashboardShell />);
      const kfdCard = container.querySelector('[data-module="kfd"]');
      expect(kfdCard).toBeTruthy();

      const eventSpy = vi.fn();
      window.addEventListener('maum:app-state-change', eventSpy);

      fireEvent.click(kfdCard);

      // React의 onClick은 kfd에 대해 window.openModule을 아예 호출하지 않는다(원본이든
      // 감싸진 버전이든 마찬가지).
      expect(originalOpenModuleSpy).not.toHaveBeenCalled();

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
      // 위 테스트와 동일한 이유로, render 이전의 원본 스파이 참조로 검증한다 — 감싸진
      // window.openModule은 non-kfd 모듈에 대해서는 이 원본을 그대로 호출로 통과시킨다.
      const originalOpenModuleSpy = window.openModule;
      const { container } = render(<StudentDashboardShell />);
      const sctCard = container.querySelector('[data-module="sct"]');
      expect(sctCard).toBeTruthy();

      fireEvent.click(sctCard);

      expect(originalOpenModuleSpy).toHaveBeenCalledWith('sct');
    });
  });

  // student-dashboard-classic.js(수정 금지, -classic 파일)의 updateStudentDashboard()는
  // document.querySelectorAll('.module-card') 전체에 card.dataset.module을 읽어 네이티브
  // addEventListener('click', ...)를 건다 — React의 onClick(이벤트 위임이라 버블링 단계에서만
  // 발동)과는 완전히 별개의 리스너다. 이 배선은 target 단계에서 React보다 먼저 실행되므로,
  // 이 테스트는 그 실제 DOM 계약(같은 카드에 네이티브 리스너가 걸린다는 것)을 그대로
  // 재현해서 StudentDashboardShell의 installKfdOpenModuleGuard()가 실제로 그 네이티브
  // 경로를 무해화하는지 검증한다. React onClick만 격리해서 보는 위쪽 테스트들은 이
  // 네이티브 배선을 흉내내지 않으므로 이 회귀를 잡지 못한다(2026-07-08 발견).
  describe('classic native listener wiring (student-dashboard-classic.js parity)', () => {
    // student-dashboard-classic.js:4519-4534의 실제 로직을 그대로 복제.
    function wireClassicModuleCardListeners(container) {
      container.querySelectorAll('.module-card').forEach((card) => {
        const module = card.dataset.module;
        if (module) {
          card.addEventListener('click', function () {
            if (typeof window.openModule === 'function') {
              window.openModule(module);
            }
          });
        }
      });
    }

    beforeEach(() => {
      window.isModuleOpening = false;
      window.isTeacherViewMode = undefined;
      mockAppState.currentScreen = 'student-dashboard';
      mockAppState.previousScreen = null;
      mockAppState.currentModule = null;
      window.scrollTo = vi.fn();
      window.requestAnimationFrame = vi.fn();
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

    it('classic native listener never reaches real openModule logic for the kfd card', () => {
      const realOpenModule = vi.fn();
      window.openModule = realOpenModule;

      // render()가 끝나면(RTL의 render는 act()로 감싸 useEffect까지 플러시한다)
      // installKfdOpenModuleGuard()가 이미 window.openModule을 감싼 상태여야 한다.
      const { container } = render(<StudentDashboardShell />);
      expect(window.openModule).not.toBe(realOpenModule);

      wireClassicModuleCardListeners(container);

      const kfdCard = container.querySelector('[data-module="kfd"]');
      expect(kfdCard).toBeTruthy();

      fireEvent.click(kfdCard);

      // classic 네이티브 리스너는 여전히 걸려 있고 여전히 window.openModule('kfd')를
      // 부르지만, 감싸진 함수가 kfd를 조용히 no-op으로 처리해 실제 로직(원본 스파이)까지는
      // 절대 도달하지 않아야 한다.
      expect(realOpenModule).not.toHaveBeenCalled();
    });

    it('classic native listener still reaches real openModule logic for a non-kfd card (e.g. sct)', () => {
      const realOpenModule = vi.fn();
      window.openModule = realOpenModule;

      const { container } = render(<StudentDashboardShell />);
      wireClassicModuleCardListeners(container);

      const sctCard = container.querySelector('[data-module="sct"]');
      expect(sctCard).toBeTruthy();

      fireEvent.click(sctCard);

      expect(realOpenModule).toHaveBeenCalledWith('sct');
    });
  });
});
