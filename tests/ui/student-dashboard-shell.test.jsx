import { describe, expect, it, vi } from 'vitest';

vi.mock('react', async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useEffect: () => {},
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
    useRef: (init) => ({ current: init }),
  };
});

vi.mock('../../src/app/AppStateContext.jsx', () => ({
  useAppState: vi.fn(() => ({ currentUser: null })),
}));

// StudentHome의 kfd 진입점(open-module.js)은 app-classic.js가 export하는 실제 AppState
// 싱글턴을 직접 import한다. 이 테스트는 node 환경(window 없음)이라 실제 app-classic.js를
// 로드하면 top-level window.* 대입에서 즉시 터진다 — legacy-globals.test.js와 동일한
// 패턴으로 모킹한다. legacy-utils-classic.js도 같은 이유(top-level window.* 대입)로 모킹.
vi.mock('../../src/app/app-classic.js', () => ({
  AppState: { currentScreen: 'student-dashboard', previousScreen: null, currentModule: null, currentUser: null },
}));

vi.mock('../../src/app/legacy-utils-classic.js', () => ({
  getEmotionIcon: (emotion) => `[${emotion}]`,
}));

// Firestore 접근 훅은 통째로 모킹(파생 계산 결과만 주입).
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

import React from 'react';
import { StudentDashboardShell } from '../../src/ui/student-shell/StudentDashboardShell.jsx';
import { useAppState } from '../../src/app/AppStateContext.jsx';

function flatten(node, out = []) {
  if (node == null) return out;
  if (typeof node === 'string' || typeof node === 'number') return out;
  if (Array.isArray(node)) { node.forEach((c) => flatten(c, out)); return out; }
  if (typeof node !== 'object') return out;
  if (typeof node.type === 'function') {
    try { flatten(node.type(node.props || {}), out); } catch (_) {}
    return out;
  }
  out.push(node);
  const ch = node.props?.children;
  if (Array.isArray(ch)) ch.forEach((c) => flatten(c, out));
  else if (ch != null) flatten(ch, out);
  return out;
}

function findById(node, id) {
  return flatten(node).find((n) => n.props?.id === id);
}

describe('StudentDashboardShell', () => {
  it('greets with default name when no currentUser', () => {
    useAppState.mockReturnValue({ currentUser: null });
    const tree = StudentDashboardShell({});
    const greeting = findById(tree, 'dashboard-greeting');
    expect(greeting?.props?.children).toContain('학생');
  });

  it('greets with student name from currentUser', () => {
    useAppState.mockReturnValue({
      currentUser: { name: '김탐험', grade: '4', class: '2', number: '9', school: 'A초' },
    });
    const tree = StudentDashboardShell({});
    const greeting = findById(tree, 'dashboard-greeting');
    expect(greeting?.props?.children).toContain('김탐험');
  });

  it('renders student-info with grade/class/number', () => {
    useAppState.mockReturnValue({
      currentUser: { name: '박탐험', grade: '3', class: '1', number: '5', school: 'A초' },
    });
    const tree = StudentDashboardShell({});
    const info = findById(tree, 'student-info');
    expect(info?.props?.children).toContain('3학년');
    expect(info?.props?.children).toContain('1반');
    expect(info?.props?.children).toContain('5번');
  });

  it('renders profile and logout buttons', () => {
    useAppState.mockReturnValue({ currentUser: null });
    const tree = StudentDashboardShell({});
    expect(findById(tree, 'student-profile-btn')).toBeTruthy();
    expect(findById(tree, 'student-dashboard-logout-btn')).toBeTruthy();
  });

  it('renders mission list (module grid 없음 — 검사류는 선생님 미션으로만)', () => {
    useAppState.mockReturnValue({ currentUser: null });
    const tree = StudentDashboardShell({});
    const missionList = flatten(tree).find((n) => typeof n.props?.className === 'string' && n.props.className.includes('sh-mission-list'));
    expect(missionList).toBeTruthy();
    const grid = flatten(tree).find((n) => n.props?.['data-react-rendered'] === 'true');
    expect(grid).toBeUndefined();
  });
});
