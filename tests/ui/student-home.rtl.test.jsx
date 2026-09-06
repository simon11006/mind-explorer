// @vitest-environment jsdom
// 학생 홈(StudentHome)의 classic 호환 계약 + 오늘의 미션 렌더링 테스트.
// v3(2026-07-10): 검사류는 선생님 미션으로만 진행 — 활동 카드 그리드 없음.
// 필수 ID(#dashboard-greeting 등)는 로딩 여부와 무관하게 항상 존재해야 한다.
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';

vi.mock('../../src/app/AppStateContext.jsx', () => ({
  useAppState: () => ({
    currentUser: { id: 'student-1', grade: '4', class: '1', number: '1', school: '한국초', name: '권율' },
  }),
}));

vi.mock('../../src/app/app-classic.js', () => ({
  AppState: { currentScreen: 'student-dashboard', previousScreen: null, currentModule: null, currentUser: null },
}));

const mockHook = vi.hoisted(() => vi.fn());
vi.mock('../../src/ui/student-home/useStudentHomeData.js', () => ({
  useStudentHomeData: mockHook,
}));

const mockRecordDailyActivity = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 'visit-1' }));
vi.mock('../../src/data/student-daily-activity-repository.js', () => ({
  recordStudentDailyActivity: mockRecordDailyActivity,
}));

vi.mock('../../src/data/class-explorer-ranking-repository.js', () => ({
  fetchExplorerRankingsWithChanges: vi.fn().mockResolvedValue({
    // 화면을 열면 기본으로 이달의 순위(class 범위)가 보인다 — class와 같은 모양으로 채운다.
    monthly: [
      { key: '한국초|4|1|2', school: '한국초', grade: '4', class: '1', rank: 1, number: '2', name: '지우', totalXp: 260, levelInfo: { level: 5, title: '통통이', icon: '🐥' } },
      { key: '한국초|4|1|1', school: '한국초', grade: '4', class: '1', rank: 2, number: '1', name: '권율', totalXp: 205, levelInfo: { level: 4, title: '삐악이', icon: '🐣' } },
    ],
    class: [
      { key: '한국초|4|1|2', school: '한국초', grade: '4', class: '1', rank: 1, number: '2', name: '지우', totalXp: 260, levelInfo: { level: 5, title: '통통이', icon: '🐥' } },
      { key: '한국초|4|1|1', school: '한국초', grade: '4', class: '1', rank: 2, number: '1', name: '권율', totalXp: 205, levelInfo: { level: 4, title: '삐악이', icon: '🐣' } },
    ],
    grade: Array.from({ length: 12 }, (_, index) => ({
      key: `한국초|4|${index % 2 + 1}|${index + 2}`,
      school: '한국초', grade: '4', class: String(index % 2 + 1), rank: index + 1,
      number: String(index + 2), name: `학생${index + 1}`, totalXp: 300 - index * 5,
      levelInfo: { level: 5, title: '통통이', icon: '🐥' },
    })).concat({
      key: '한국초|4|1|1', school: '한국초', grade: '4', class: '1', rank: 13,
      number: '1', name: '권율', totalXp: 205, levelInfo: { level: 4, title: '삐악이', icon: '🐣' },
    }),
    school: [
      { key: '한국초|4|1|1', school: '한국초', grade: '4', class: '1', rank: 1, number: '1', name: '권율', totalXp: 205, levelInfo: { level: 4, title: '삐악이', icon: '🐣' } },
    ],
  }),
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
    levelInfo: {
      level: 4, title: '꼬마 탐험가', icon: '🎒', totalXp: 205,
      xpInLevel: 25, xpForNext: 100, xpToNext: 75, progressPercent: 25,
      nextEvolution: { level: 5, title: '통통이', icon: '🐥' },
    },
    streak: 3,
    dailyQuests: [
      { id: 'emotion-today', moduleId: 'emotion', icon: '🧭', title: '오늘 마음 기록하기', description: '감정나침반', xp: 10, done: true },
      { id: 'emotion-learning', moduleId: 'emotion-learning', icon: '📚', title: '오늘의 감정 단어 배우기', description: '새 단어 3개가 기다리고 있어요', xp: 5, done: false },
      { id: 'worry-friends', moduleId: 'worry', icon: '👀', title: '친구들의 고민 살펴보기', description: '친구들의 이야기를 읽어봐요', xp: 3, done: false, completion: 'daily-visit' },
    ],
    missionItems: [
      { id: 'm1', testId: 'sct', moduleId: 'sct', icon: '📝', title: '생각 탐험수첩', message: '이번 주에 해보세요', dueDate: '2026-07-12', daysLeft: 2, xp: 30, done: false },
    ],
    todayEmotion: { emotion: '기뻐', intensity: 3 },
    worryVisitedToday: false,
    counseling: { id: 'c1', ymd: '2026-07-11', time: '13:00', teacherName: '김교사', location: '상담실' },
    stats: { emotionDays: 12, testCount: 3, badgeCount: 4 },
  },
  refetch: () => {},
};

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  mockRecordDailyActivity.mockClear();
});

describe('StudentHome — classic 호환 계약', () => {
  it('로딩 중에도 필수 ID와 빠른 링크가 즉시 렌더된다', () => {
    mockHook.mockReturnValue({ loading: true, error: '', data: null, refetch: () => {} });
    const { container } = render(<StudentHome />);

    for (const id of ['dashboard-greeting', 'student-info', 'current-date', 'student-profile-btn', 'student-dashboard-logout-btn']) {
      expect(container.querySelector(`#${id}`)).toBeTruthy();
    }
    // classic 알림 주입 무해화: #student-dashboard 직속 header 요소를 쓰지 않는다
    expect(container.querySelector('header')).toBeNull();
    // 검사류 활동 그리드는 없다(선생님 미션으로만 진행)
    expect(container.querySelector('.modules-grid')).toBeNull();
    expect(container.querySelector('.sh-quick-ranking')).toBeTruthy();
  });

  it('마음 탐험 순위 버튼이 범위별 레벨 순위 화면을 연다', async () => {
    mockHook.mockReturnValue(LOADED);
    const { container } = render(<StudentHome />);

    fireEvent.click(container.querySelector('.sh-quick-ranking'));
    expect(container.textContent).toContain('마음 탐험 순위');
    await waitFor(() => expect(container.querySelectorAll('.sh-ranking-list li').length).toBe(2));
    expect(container.textContent).toContain('나의 현재 순위');

    fireEvent.click([...container.querySelectorAll('.sh-ranking-tabs button')]
      .find((button) => button.textContent === '학년 전체'));
    expect(container.querySelectorAll('.sh-ranking-list li').length).toBe(10);
    expect(container.querySelector('.sh-ranking-mine')?.textContent).toContain('13위');
    expect(container.textContent).toContain('상위 10명까지 표시');
    expect(container.querySelector('.sh-ranking-list .sh-rank-name strong')?.textContent).toBe('1반 학생1');

    fireEvent.click([...container.querySelectorAll('.sh-ranking-tabs button')]
      .find((button) => button.textContent === '학교 전체'));
    expect(container.querySelector('.sh-ranking-list .sh-rank-name strong')?.textContent).toBe('4학년 1반 권율');
  });
});

describe('StudentHome — 태블릿 2열 배치(has-teacher-items)', () => {
  it('선생님 안내가 있으면 루트에 has-teacher-items 클래스를 붙인다(미션 옆에 자리를 만들기 위함)', () => {
    mockHook.mockReturnValue(LOADED);
    const { container } = render(<StudentHome />);
    expect(container.querySelector('.student-home.has-teacher-items')).toBeTruthy();
  });

  it('선생님 안내가 없으면 has-teacher-items가 붙지 않는다(미션이 전체 폭을 쓰도록)', () => {
    mockHook.mockReturnValue({ ...LOADED, data: { ...LOADED.data, missionItems: [], homeItems: [] } });
    const { container } = render(<StudentHome />);
    expect(container.querySelector('.student-home.has-teacher-items')).toBeNull();
    expect(container.querySelector('.student-home')).toBeTruthy();
  });
});

describe('StudentHome — 오늘의 미션 / 레벨', () => {
  it('선생님 활동과 오늘의 기본 미션을 별도 구역으로 렌더한다', () => {
    mockHook.mockReturnValue(LOADED);
    const { container } = render(<StudentHome />);

    expect(container.textContent).toContain('오늘의 미션');
    expect(container.textContent).toContain('선생님의 추천 활동');
    expect(container.querySelector('.sh-teacher-activities')).toBeTruthy();
    expect(container.querySelector('.sh-teacher-activities .sh-section-title .bx-star')).toBeTruthy();
    expect(container.querySelectorAll('.sh-todo .sh-mission-tag').length).toBe(0);
    expect(container.querySelectorAll('.sh-mission-tag.is-teacher').length).toBe(1);
    expect(container.querySelectorAll('.sh-teacher-list .sh-mission-icon').length).toBe(0);
    expect(container.querySelectorAll('.sh-todo .sh-mission-icon').length).toBe(3);
    expect(container.textContent).toContain('오늘 마음 기록하기');
    expect(container.textContent).toContain('오늘의 감정 단어 배우기');
    expect(container.textContent).toContain('친구들의 고민 살펴보기');
    expect(container.textContent).toContain('생각 탐험수첩');
    expect(container.textContent).toContain('이번 주에 해보세요');
    expect(container.textContent).toContain('D-2');
    expect(container.textContent).toContain('1 / 3 완료');
  });

  // 2026-09-06: 클릭만 하고 바로 나가는 학생이 많다는 피드백에 따라, 방문 XP는 이제
  // 클릭 시점이 아니라 글을 실제로 읽었을 때(WorryPostDetail) 지급된다 — 클릭은 그저
  // 모듈을 열 뿐, 아무것도 즉시 기록하거나 완료 처리하지 않는다.
  it('친구 고민 미션을 열면 worry 모듈만 열고, 방문 XP는 그 자리에서 기록하지 않는다', () => {
    mockHook.mockReturnValue(LOADED);
    const openModuleSpy = vi.fn();
    window.openModule = openModuleSpy;
    const { container } = render(<StudentHome />);
    const worryRow = [...container.querySelectorAll('.sh-todo .sh-mission')]
      .find((row) => row.textContent.includes('친구들의 고민 살펴보기'));
    fireEvent.click(worryRow.querySelector('button'));
    expect(openModuleSpy).toHaveBeenCalledWith('worry');
    expect(worryRow.classList.contains('is-done')).toBe(false);
    expect(worryRow.textContent).toContain('+3 XP');
    expect(mockRecordDailyActivity).not.toHaveBeenCalled();
    delete window.openModule;
  });

  // 글을 읽고 나서(다른 React 루트인 WorryPostDetail) XP가 기록되면, 그 사실을
  // 커스텀 이벤트로 알려받아 홈 화면의 완료/XP 표시를 새로고침한다.
  it('maum:worry-visit-recorded 이벤트를 받으면 데이터를 다시 불러온다', () => {
    const refetchSpy = vi.fn();
    mockHook.mockReturnValue({ ...LOADED, refetch: refetchSpy });
    render(<StudentHome />);
    window.dispatchEvent(new CustomEvent('maum:worry-visit-recorded'));
    expect(refetchSpy).toHaveBeenCalledTimes(1);
  });

  it('완료 미션은 체크 표시 + 비활성, 미완료 미션 행 클릭 시 모듈이 열린다', () => {
    mockHook.mockReturnValue(LOADED);
    const openModuleSpy = vi.fn();
    window.openModule = openModuleSpy;
    const { container } = render(<StudentHome />);

    expect(container.querySelectorAll('.sh-mission.is-done').length).toBe(1);
    expect(container.querySelectorAll('.sh-mission-check').length).toBe(1);

    const teacherRow = container.querySelector('.sh-teacher-list .sh-mission-row');
    fireEvent.click(teacherRow);
    expect(openModuleSpy).toHaveBeenCalledWith('sct');

    openModuleSpy.mockClear();
    fireEvent.click(container.querySelector('.sh-todo .sh-mission-row')); // 완료된 emotion 미션 — disabled
    expect(openModuleSpy).not.toHaveBeenCalled();
    delete window.openModule;
  });

  it('선생님이 보낸 사이트를 새 창으로 연다', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    mockHook.mockReturnValue({
      ...LOADED,
      data: {
        ...LOADED.data,
        missionItems: [{ id: 'link-1', type: 'link', icon: '🔗', title: '어린이과학관', url: 'https://example.com/', message: '수업 자료예요', xp: 0, done: false }],
      },
    });
    const { container } = render(<StudentHome />);

    fireEvent.click(container.querySelector('.sh-site-tile'));
    expect(openSpy).toHaveBeenCalledWith('https://example.com/', '_blank', 'noopener,noreferrer');
    const favicon = container.querySelector('.sh-site-icon img');
    expect(favicon?.getAttribute('src')).toBe('https://example.com/favicon.ico');
    fireEvent.error(favicon);
    const fallbackFavicon = container.querySelector('.sh-site-icon img');
    expect(fallbackFavicon?.getAttribute('src')).toContain('google.com/s2/favicons');
    fireEvent.error(fallbackFavicon);
    expect(container.querySelector('.sh-site-icon img')).toBeNull();
    expect(container.querySelector('.sh-site-icon .bx-world')).toBeTruthy();
    openSpy.mockRestore();
  });

  it('replaces a low-resolution automatic favicon with the next fallback', () => {
    mockHook.mockReturnValue({
      ...LOADED,
      data: {
        ...LOADED.data,
        missionItems: [{ id: 'link-1', type: 'link', title: '작은 아이콘', url: 'https://example.com/', xp: 0, done: false }],
      },
    });
    const { container } = render(<StudentHome />);
    const favicon = container.querySelector('.sh-site-icon img');
    Object.defineProperties(favicon, {
      naturalWidth: { configurable: true, value: 16 },
      naturalHeight: { configurable: true, value: 16 },
    });

    fireEvent.load(favicon);
    expect(container.querySelector('.sh-site-icon img')?.getAttribute('src')).toContain('google.com/s2/favicons');
  });

  it('shows a teacher-uploaded image as the site icon', () => {
    const customIcon = 'data:image/png;base64,aWNvbg==';
    mockHook.mockReturnValue({
      ...LOADED,
      data: {
        ...LOADED.data,
        missionItems: [],
        homeItems: [{ key: 'link:class', type: 'link', icon: 'custom', customIcon, title: '학급 사이트', url: 'https://example.com/' }],
      },
    });
    const { container } = render(<StudentHome />);

    expect(container.querySelector('.sh-site-icon img')?.getAttribute('src')).toBe(customIcon);
  });

  it('saved home layout is shown in the configured order', () => {
    mockHook.mockReturnValue({
      ...LOADED,
      data: {
        ...LOADED.data,
        missionItems: [],
        homeItems: [
          { key: 'link:science', type: 'link', icon: 'science', title: '과학관', url: 'https://example.com/' },
          { key: 'module:sct', type: 'module', moduleId: 'sct', icon: '📝', title: '생각 탐험수첩' },
        ],
      },
    });
    const { container } = render(<StudentHome />);
    expect(container.querySelector('.sh-site-title')?.textContent).toBe('과학관');
    expect(container.querySelector('.sh-site-icon .bx-test-tube')).toBeTruthy();
    expect(container.querySelector('.sh-teacher-list .sh-mission-title')?.textContent).toBe('생각 탐험수첩');
    expect(container.querySelector('.sh-teacher-list').compareDocumentPosition(container.querySelector('.sh-site-section')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('레벨/칭호/XP 진행이 표시된다', () => {
    mockHook.mockReturnValue(LOADED);
    const { container } = render(<StudentHome />);

    expect(container.querySelector('.sh-level-value')?.textContent).toBe('Lv.4');
    expect(container.textContent).toContain('꼬마 탐험가');
    expect(container.textContent).toContain('25 / 100 XP');
    expect(container.querySelector('.sh-xp-bar')).toBeNull();
    expect(container.querySelector('.sh-level-ring')?.getAttribute('aria-valuenow')).toBe('25');
    const infoChildren = [...container.querySelector('.sh-level-info').children];
    expect(infoChildren.at(-1).classList.contains('sh-evolution-hint')).toBe(true);
    expect(container.querySelector('.sh-top-card > .sh-hero')).toBeTruthy();
    expect(container.querySelector('.sh-top-card > .sh-level')).toBeTruthy();
    expect(container.querySelector('.sh-top-card').style.getPropertyValue('--sh-header-background')).toContain('student-header-garden.png');
  });

  it('keeps only the main teacher-activities heading without the duplicate kicker', () => {
    mockHook.mockReturnValue(LOADED);
    const { container } = render(<StudentHome />);
    expect(container.querySelector('.sh-section-kicker')).toBeNull();
    expect(container.textContent).toContain('선생님의 추천 활동');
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
