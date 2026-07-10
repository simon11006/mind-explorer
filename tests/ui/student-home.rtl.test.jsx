// @vitest-environment jsdom
// 학생 홈(StudentHome)의 classic 호환 계약 + 오늘의 미션 렌더링 테스트.
// 계약(설계 문서 D절): 필수 ID/클래스는 로딩 여부와 무관하게 항상 존재해야 하고,
// .module-card는 Firestore 응답을 기다리지 않고 마운트 즉시 렌더돼야 한다
// (classic updateStudentDashboard/applyStudentModuleVisibility가 showScreen 시점에 카드를 찾는다).
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent } from '@testing-library/react';

vi.mock('../../src/app/AppStateContext.jsx', () => ({
  useAppState: () => ({
    currentUser: { grade: '4', class: '1', number: '1', school: '한국초', name: '권율' },
  }),
}));

vi.mock('../../src/app/app-classic.js', () => ({
  AppState: { currentScreen: 'student-dashboard', previousScreen: null, currentModule: null, currentUser: null },
}));

const mockHook = vi.hoisted(() => vi.fn());
vi.mock('../../src/ui/student-home/useStudentHomeData.js', () => ({
  useStudentHomeData: mockHook,
}));

import { StudentHome } from '../../src/ui/student-home/StudentHome.jsx';

// 이 테스트 환경의 jsdom localStorage는 동작하지 않는다(legacy-globals.test.js와 동일 이슈)
// — 수동 스텁을 window에 설치한다.
const store = new Map();
const localStorageStub = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};
Object.defineProperty(window, 'localStorage', { value: localStorageStub, configurable: true });

const LOADED = {
  loading: false,
  error: '',
  data: {
    todayYmd: '2026-07-10',
    xp: { totalXp: 205, breakdown: {} },
    levelInfo: { level: 4, title: '꼬마 탐험가', icon: '🎒', totalXp: 205, xpInLevel: 25, xpForNext: 100, xpToNext: 75, progressPercent: 25 },
    streak: 3,
    dailyQuests: [
      { id: 'emotion-today', moduleId: 'emotion', icon: '🧭', title: '오늘 마음 기록하기', description: '감정나침반', xp: 10, done: true },
      { id: 'emotion-learning', moduleId: 'emotion-learning', icon: '📚', title: '감정 단어 배우기 — 레벨 2', description: '', xp: 25, done: false },
    ],
    missionItems: [
      { id: 'm1', testId: 'sct', moduleId: 'sct', icon: '📝', title: '생각 탐험수첩', message: '이번 주에 해보세요', dueDate: '2026-07-12', daysLeft: 2, xp: 30, done: false },
    ],
    todayEmotion: { emotion: '기뻐', intensity: 3 },
    counseling: { id: 'c1', ymd: '2026-07-11', time: '13:00', teacherName: '김교사', location: '상담실' },
    stats: { emotionDays: 12, testCount: 3, badgeCount: 4 },
  },
  refetch: () => {},
};

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('StudentHome — classic 호환 계약', () => {
  it('로딩 중에도 필수 ID/클래스와 모듈 카드가 즉시 렌더된다', () => {
    mockHook.mockReturnValue({ loading: true, error: '', data: null, refetch: () => {} });
    const { container } = render(<StudentHome />);

    for (const id of ['dashboard-greeting', 'student-info', 'current-date', 'student-profile-btn', 'student-dashboard-logout-btn']) {
      expect(container.querySelector(`#${id}`)).toBeTruthy();
    }
    const grid = container.querySelector('.modules-grid');
    expect(grid?.dataset.reactRendered).toBe('true');
    expect(container.querySelectorAll('.module-card[data-module][data-screen]').length).toBeGreaterThan(5);
    // classic 알림 주입 무해화: #student-dashboard 직속 header 요소를 쓰지 않는다
    expect(container.querySelector('header')).toBeNull();
  });

  it('kfd 카드에 data-module이 유지된다(학급별 모듈 숨김 배선)', () => {
    mockHook.mockReturnValue(LOADED);
    const { container } = render(<StudentHome />);
    expect(container.querySelector('.module-card[data-module="kfd"]')).toBeTruthy();
  });
});

describe('StudentHome — 오늘의 미션 / 레벨', () => {
  it('매일/선생님 태그로 구분된 미션 체크리스트가 렌더된다', () => {
    mockHook.mockReturnValue(LOADED);
    const { container } = render(<StudentHome />);

    expect(container.textContent).toContain('오늘의 미션');
    const dailyTags = container.querySelectorAll('.sh-mission-tag.is-daily');
    const teacherTags = container.querySelectorAll('.sh-mission-tag.is-teacher');
    expect(dailyTags.length).toBe(2);
    expect(teacherTags.length).toBe(1);
    expect(container.textContent).toContain('오늘 마음 기록하기');
    expect(container.textContent).toContain('생각 탐험수첩');
    expect(container.textContent).toContain('이번 주에 해보세요');
    expect(container.textContent).toContain('D-2');
    expect(container.textContent).toContain('1 / 3 완료');
  });

  it('완료 미션은 체크 표시 + 비활성, 미완료 미션 행 클릭 시 모듈이 열린다', () => {
    mockHook.mockReturnValue(LOADED);
    const openModuleSpy = vi.fn();
    window.openModule = openModuleSpy;
    const { container } = render(<StudentHome />);

    expect(container.querySelectorAll('.sh-mission.is-done').length).toBe(1);
    expect(container.querySelectorAll('.sh-mission-check').length).toBe(1);

    const rows = [...container.querySelectorAll('.sh-mission-row')];
    fireEvent.click(rows[rows.length - 1]); // 선생님 미션(sct)
    expect(openModuleSpy).toHaveBeenCalledWith('sct');

    openModuleSpy.mockClear();
    fireEvent.click(rows[0]); // 완료된 emotion 미션 — disabled
    expect(openModuleSpy).not.toHaveBeenCalled();
    delete window.openModule;
  });

  it('활동 그리드 카드에 미션/완료 배지가 표시된다', () => {
    mockHook.mockReturnValue(LOADED);
    const { container } = render(<StudentHome />);

    const emotionBadge = container.querySelector('.module-card[data-module="emotion"] .module-card-badge');
    expect(emotionBadge?.classList.contains('is-done')).toBe(true);
    const learningBadge = container.querySelector('.module-card[data-module="emotion-learning"] .module-card-badge');
    expect(learningBadge?.classList.contains('is-daily')).toBe(true);
    const sctBadge = container.querySelector('.module-card[data-module="sct"] .module-card-badge');
    expect(sctBadge?.classList.contains('is-teacher')).toBe(true);
    expect(container.querySelector('.module-card[data-module="htp"] .module-card-badge')).toBeNull();
  });

  it('레벨/칭호/XP 진행이 표시된다', () => {
    mockHook.mockReturnValue(LOADED);
    const { container } = render(<StudentHome />);

    expect(container.querySelector('.sh-level-value')?.textContent).toBe('4');
    expect(container.textContent).toContain('꼬마 탐험가');
    expect(container.textContent).toContain('25 / 100 XP');
    expect(container.querySelector('.sh-xp-fill')?.style.width).toBe('25%');
  });

  it('스트릭/오늘의 마음/상담 알림/빈 미션 상태가 렌더된다', () => {
    mockHook.mockReturnValue(LOADED);
    const { container, rerender } = render(<StudentHome />);

    expect(container.textContent).toContain('3일 연속 기록');
    expect(container.textContent).toContain('기뻐');
    expect(container.textContent).toContain('상담');
    expect(container.textContent).toContain('7월 11일');

    mockHook.mockReturnValue({
      ...LOADED,
      data: { ...LOADED.data, dailyQuests: [], missionItems: [], counseling: null, streak: 0, todayEmotion: null },
    });
    rerender(<StudentHome />);
    expect(container.textContent).toContain('오늘은 미션이 없어요');
  });

  it('레벨업 시 축하 오버레이가 1회 표시된다', () => {
    const key = 'maum:lastSeenLevel:한국초_4_1_1';
    window.localStorage.setItem(key, '3');
    mockHook.mockReturnValue(LOADED); // level 4 > 3
    const { container } = render(<StudentHome />);

    expect(container.querySelector('.sh-levelup')).toBeTruthy();
    expect(container.textContent).toContain('LEVEL UP!');
    expect(window.localStorage.getItem(key)).toBe('4');

    fireEvent.click(container.querySelector('.sh-levelup-btn'));
    expect(container.querySelector('.sh-levelup')).toBeNull();
  });

  it('첫 방문(저장값 없음)에는 축하 없이 현재 레벨만 기록한다', () => {
    mockHook.mockReturnValue(LOADED);
    const { container } = render(<StudentHome />);

    expect(container.querySelector('.sh-levelup')).toBeNull();
    expect(window.localStorage.getItem('maum:lastSeenLevel:한국초_4_1_1')).toBe('4');
  });
});
