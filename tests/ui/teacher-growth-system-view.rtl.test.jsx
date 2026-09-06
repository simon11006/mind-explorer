// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';

// 뷰가 '우리 반 순위' 패널을 함께 불러오므로 Firestore 경로를 막아둔다.
vi.mock('../../src/app/firebase.js', () => ({
  db: {},
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  getDocs: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
}));
vi.mock('../../src/app/app-classic.js', () => ({ AppState: { currentUser: {} } }));
vi.mock('../../src/data/class-explorer-ranking-repository.js', () => ({
  fetchExplorerRankingsWithChanges: vi.fn(() => Promise.resolve({ class: [], grade: [], school: [], monthly: [] })),
}));
import { TeacherGrowthSystemView } from '../../src/ui/teacher-growth-system/TeacherGrowthSystemView.jsx';
import { BADGE_CATALOG, BADGE_TIER_XP } from '../../src/data/badge-catalog.js';
import { LEVEL_BANDS, MAX_STUDENT_LEVEL, XP_RULES, cumulativeXpForLevel } from '../../src/data/student-xp.js';

afterEach(cleanup);

const clickTab = (container, label) => {
  const tab = Array.from(container.querySelectorAll('.tgs-subtabs button'))
    .find((button) => button.textContent.includes(label));
  expect(tab, `${label} 하위 탭을 찾지 못했다`).toBeTruthy();
  fireEvent.click(tab);
  return tab;
};

describe('TeacherGrowthSystemView', () => {
  it('성장 카드·레벨업 시스템·우리 반 순위 세 하위 탭을 제공한다', () => {
    const { container } = render(<TeacherGrowthSystemView />);
    const tabs = container.querySelectorAll('.tgs-subtabs button');
    expect(tabs).toHaveLength(3);
    expect(container.textContent).toContain('성장 카드');
    expect(container.textContent).toContain('레벨업 시스템');
    // 학생 화면에만 있던 마음 탐험 순위를 교사도 여기서 본다(2026-08-27).
    expect(container.textContent).toContain('우리 반 순위');
  });

  it('기본으로 성장 카드 탭이 열리고 카드 목록과 획득 조건을 보여준다', () => {
    const { container } = render(<TeacherGrowthSystemView />);
    expect(container.querySelector('.tgs-subtabs button.is-active').textContent).toContain('성장 카드');
    expect(container.textContent).toContain('전체 카드');
    expect(container.textContent).toContain(`${BADGE_CATALOG.length}장`);
    // 교사 화면이므로 획득 조건이 실제로 보여야 한다.
    expect(container.querySelector('.tgs-table').textContent).toContain('획득 조건');
    expect(container.textContent).toContain('첫 걸음 카드');
  });

  it('레벨업 시스템 탭에서 경험치 획득 경로와 레벨 구조를 보여준다', () => {
    const { container } = render(<TeacherGrowthSystemView />);
    clickTab(container, '레벨업 시스템');

    expect(container.textContent).toContain('경험치는 어떤 활동에서 얻나요?');
    // 활동별 경험치가 실제 XP_RULES 값으로 나온다.
    expect(container.textContent).toContain('감정 기록');
    expect(container.textContent).toContain(`${XP_RULES.emotionRecord} XP`);
    expect(container.textContent).toContain(`${XP_RULES.testComplete} XP`);

    // 레벨/마음 친구 표
    expect(container.textContent).toContain('레벨과 마음 친구');
    expect(container.textContent).toContain(`Lv.${MAX_STUDENT_LEVEL}`);
    LEVEL_BANDS.forEach((band) => {
      expect(container.textContent, `${band.title} 진화 단계가 없다`).toContain(band.title);
    });
    expect(container.textContent).toContain(cumulativeXpForLevel(MAX_STUDENT_LEVEL).toLocaleString());
  });

  it('탭을 바꾸면 이전 탭 내용은 사라진다', () => {
    const { container } = render(<TeacherGrowthSystemView />);
    expect(container.textContent).toContain('무엇을 해낸 카드인지');

    clickTab(container, '레벨업 시스템');
    expect(container.textContent).not.toContain('무엇을 해낸 카드인지');

    clickTab(container, '성장 카드');
    expect(container.textContent).toContain('무엇을 해낸 카드인지');
    expect(container.textContent).not.toContain('레벨과 마음 친구');
  });

  it('교사 전용 안내는 탭과 무관하게 항상 보인다', () => {
    const { container } = render(<TeacherGrowthSystemView />);
    expect(container.querySelectorAll('.tgs-notice')).toHaveLength(1);
    expect(container.textContent).toContain('이 정보는 교사만 볼 수 있습니다');

    clickTab(container, '레벨업 시스템');
    expect(container.querySelectorAll('.tgs-notice')).toHaveLength(1);
    expect(container.textContent).toContain('이 정보는 교사만 볼 수 있습니다');
  });

  it('경험치 범위를 카탈로그 실제 값으로 안내한다', () => {
    const { container } = render(<TeacherGrowthSystemView />);
    expect(container.textContent).toContain(`${BADGE_TIER_XP[1]}~${BADGE_TIER_XP[10]} XP`);
  });

  it('하위 탭에 접근성 속성(role/aria)이 붙어 있다', () => {
    const { container } = render(<TeacherGrowthSystemView />);
    expect(container.querySelector('[role="tablist"]')).toBeTruthy();
    const active = container.querySelector('.tgs-subtabs button.is-active');
    expect(active.getAttribute('aria-selected')).toBe('true');
    const panel = container.querySelector('[role="tabpanel"]');
    expect(panel.getAttribute('aria-labelledby')).toBe(active.id);
  });
});
