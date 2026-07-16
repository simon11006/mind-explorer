// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';

vi.mock('../../src/app/AppStateContext.jsx', () => ({
  useAppState: () => ({
    currentUser: { grade: '4', class: '3', number: '7', school: 'B초', name: '이서연' },
  }),
}));

// StudentHome의 kfd 진입점(open-module.js)은 app-classic.js가 export하는 실제 AppState
// 싱글턴을 직접 import한다 — 테스트에서는 모킹(클래식 래칫으로 export 추가 불가).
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
      levelInfo: { level: 3, title: '꼬마 탐험가', icon: '🎒', totalXp: 120, xpInLevel: 20, xpForNext: 80, xpToNext: 60, progressPercent: 25 },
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
  it('renders student hero with greeting', () => {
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

  it('renders mission checklist instead of module grid', () => {
    const { container } = render(<StudentDashboardShell />);
    expect(container.querySelector('.sh-mission-list')).toBeTruthy();
    expect(container.querySelector('.modules-grid')).toBeNull();
  });

  it('renders dashboard footer with 내 기록 보기/로그아웃/우리 반 탐험대 buttons', () => {
    const { container } = render(<StudentDashboardShell />);
    expect(container.querySelector('#student-profile-btn')).toBeTruthy();
    expect(container.querySelector('#student-dashboard-logout-btn')).toBeTruthy();
    expect(container.querySelector('.sh-quick-ranking')).toBeTruthy();
  });

  it('installs the kfd openModule guard on mount (classic 네이티브 경로 무해화)', () => {
    const realOpenModule = vi.fn();
    window.openModule = realOpenModule;

    render(<StudentDashboardShell />);
    // 마운트 시 installKfdOpenModuleGuard()가 window.openModule을 감싼다.
    expect(window.openModule).not.toBe(realOpenModule);

    window.openModule('kfd'); // 가드: no-op
    expect(realOpenModule).not.toHaveBeenCalled();

    window.openModule('sct'); // non-kfd는 원본으로 통과
    expect(realOpenModule).toHaveBeenCalledWith('sct');

    delete window.openModule;
  });
});
