// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';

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

// vi.mock은 파일 맨 위로 끌어올려지므로 팩토리 안에서 모듈 상태를 만든다.
vi.mock('../../src/app/app-classic.js', () => ({ AppState: { currentUser: null } }));

const fetchExplorerRankingsWithChanges = vi.fn();
vi.mock('../../src/data/class-explorer-ranking-repository.js', () => ({
  fetchExplorerRankingsWithChanges: (...args) => fetchExplorerRankingsWithChanges(...args),
}));

import { AppState } from '../../src/app/app-classic.js';
import { TeacherClassRanking } from '../../src/ui/teacher-growth-system/TeacherClassRanking.jsx';

afterEach(cleanup);
beforeEach(() => {
  AppState.currentUser = { school: '한국초', grade: '4', class: '1' };
  fetchExplorerRankingsWithChanges.mockReset();
});

function row(overrides = {}) {
  return {
    key: 'k1', school: '한국초', grade: '4', class: '1', number: '1', name: '권율',
    totalXp: 120, rank: 1, levelInfo: { level: 3, icon: '🐣', title: '탐험 새싹' },
    ...overrides,
  };
}

async function renderRanking(rankings) {
  fetchExplorerRankingsWithChanges.mockResolvedValue({ class: [], grade: [], school: [], monthly: [], ...rankings });
  const utils = render(<TeacherClassRanking />);
  await act(async () => {});
  return utils;
}

const scopeButtons = (container) => [...container.querySelectorAll('.tgs-filter button')];
const clickScope = (container, label) => {
  fireEvent.click(scopeButtons(container).find((b) => b.textContent.trim() === label));
};

describe('TeacherClassRanking', () => {
  it('학생 화면과 같은 4개 범위를 월별 순위부터 보여주고 기본은 월별 순위다', async () => {
    const { container } = await renderRanking({ monthly: [row()] });
    expect(scopeButtons(container).map((b) => b.textContent.trim()))
      .toEqual(['월별 순위', '우리 반', '학년 전체', '학교 전체']);
    expect(container.querySelector('.tgs-filter button.is-active').textContent.trim()).toBe('월별 순위');
  });

  it('교사 계정의 학교·학년·반과 이번 달로 순위를 조회하고, 이번 달 전일 대비도 함께 계산한다', async () => {
    await renderRanking({ monthly: [row()] });
    const currentMonth = new Date().toISOString().slice(0, 7);
    expect(fetchExplorerRankingsWithChanges).toHaveBeenCalledWith(
      { school: '한국초', grade: '4', class: '1' },
      expect.anything(),
      currentMonth,
      { includeMonthlyChanges: true },
    );
  });

  // 2026-09-06 문의: "이달의 순위"가 이번 달로 고정돼 지난달과 비교해볼 수 없었다.
  it('월별 순위 범위에서 달을 고르면 그 달 기준으로 다시 조회한다', async () => {
    const { container } = await renderRanking({ monthly: [row()] });
    const select = container.querySelector('.tgs-month-picker select');
    expect(select).toBeTruthy();

    const currentMonth = new Date().toISOString().slice(0, 7);
    const [year, month] = currentMonth.split('-').map(Number);
    const previousMonth = new Date(year, month - 2, 1);
    const previousMonthValue = `${previousMonth.getFullYear()}-${String(previousMonth.getMonth() + 1).padStart(2, '0')}`;

    fetchExplorerRankingsWithChanges.mockClear();
    fetchExplorerRankingsWithChanges.mockResolvedValue({ class: [], grade: [], school: [], monthly: [] });
    await act(async () => { fireEvent.change(select, { target: { value: previousMonthValue } }); });

    expect(fetchExplorerRankingsWithChanges).toHaveBeenCalledWith(
      { school: '한국초', grade: '4', class: '1' },
      expect.anything(),
      previousMonthValue,
      { includeMonthlyChanges: false },
    );
    expect(select.value).toBe(previousMonthValue);
  });

  it('다른 범위(우리 반)에서는 달 선택기를 보여주지 않는다', async () => {
    const { container } = await renderRanking({ monthly: [row()] });
    clickScope(container, '우리 반');
    expect(container.querySelector('.tgs-month-picker')).toBeNull();
  });

  it('학생별 순위·레벨·경험치를 표로 보여준다', async () => {
    const { container } = await renderRanking({
      monthly: [row({ name: '권율', rank: 1, totalXp: 120, levelInfo: { level: 3, icon: '🐣', title: '탐험 새싹' } })],
    });
    const cells = container.querySelector('.tgs-rank-table tbody tr').textContent;
    expect(cells).toContain('1');
    expect(cells).toContain('1번 권율');
    expect(cells).toContain('Lv.3');
    expect(cells).toContain('120');
  });

  it('우리 반 누적 순위로 요약(인원·평균 경험치·최고 레벨)을 계산한다', async () => {
    const { container } = await renderRanking({
      class: [
        row({ key: 'a', totalXp: 100, levelInfo: { level: 2, icon: '🐣', title: '새싹' } }),
        row({ key: 'b', totalXp: 200, levelInfo: { level: 5, icon: '🌱', title: '탐험가' } }),
      ],
    });
    const summary = container.querySelector('.tgs-summary').textContent;
    expect(summary).toContain('2명');
    expect(summary).toContain('150 XP');
    expect(summary).toContain('Lv.5');
  });

  it('우리 반·이달의 순위는 전원을, 학년·학교는 상위 10명만 보여준다', async () => {
    const many = Array.from({ length: 14 }, (_, i) => row({ key: `k${i}`, rank: i + 1, number: String(i + 1) }));
    const { container } = await renderRanking({ monthly: many, grade: many });

    expect(container.querySelectorAll('.tgs-rank-table tbody tr')).toHaveLength(14);
    clickScope(container, '학년 전체');
    expect(container.querySelectorAll('.tgs-rank-table tbody tr')).toHaveLength(10);
  });

  it('학년·학교 순위에서는 우리 반 학생 줄을 짚어준다', async () => {
    const { container } = await renderRanking({
      grade: [
        row({ key: 'ours', class: '1', name: '권율', rank: 1 }),
        row({ key: 'other', class: '2', name: '지우', rank: 2 }),
      ],
    });
    clickScope(container, '학년 전체');
    const rows = [...container.querySelectorAll('.tgs-rank-table tbody tr')];
    expect(rows[0].classList.contains('is-ours')).toBe(true);
    expect(rows[1].classList.contains('is-ours')).toBe(false);
  });

  it('기록이 없으면 범위에 맞는 안내를 보여준다', async () => {
    const { container } = await renderRanking({});
    expect(container.textContent).toContain('이번 달에는 아직 쌓인 활동 기록이 없습니다');
    clickScope(container, '우리 반');
    expect(container.textContent).toContain('아직 순위를 매길 활동 기록이 없습니다');
  });

  it('조회에 실패하면 표 대신 안내를 보여준다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fetchExplorerRankingsWithChanges.mockRejectedValue(new Error('네트워크'));
    const { container } = render(<TeacherClassRanking />);
    await act(async () => {});
    expect(container.querySelector('.tgs-rank-state.is-error').textContent).toContain('순위를 불러오지 못했습니다');
    expect(container.querySelector('.tgs-rank-table')).toBeNull();
    console.error.mockRestore();
  });

  it('학교 정보가 없으면 조회하지 않고 안내만 보여준다', async () => {
    AppState.currentUser = {};
    const { container } = render(<TeacherClassRanking />);
    await act(async () => {});
    expect(fetchExplorerRankingsWithChanges).not.toHaveBeenCalled();
    expect(container.textContent).toContain('학교 정보가 없어');
  });

  // 순위를 평가로 읽으면 이 앱의 취지가 깨진다 — 경고 문구는 화면에서 사라지면 안 된다.
  it('순위를 평가로 쓰지 말라는 안내를 함께 보여준다', async () => {
    const { container } = await renderRanking({ monthly: [row()] });
    expect(container.textContent).toContain('마음이 건강한 순서가 아닙니다');
    expect(container.textContent).toContain('평가에 쓰지 말아주세요');
  });

  // 2026-09-06 요청: "전날 6등이었는데 떨어졌으면 ↓와 함께 6이 보이면 좋겠다"
  describe('전일 대비 순위 변동 배지', () => {
    it('상승/하락/동일/신규를 각각 다른 배지로 보여준다', async () => {
      const { container } = await renderRanking({
        monthly: [
          row({ key: 'up', rank: 1, rankChange: { type: 'up', delta: 6 } }),
          row({ key: 'down', rank: 2, rankChange: { type: 'down', delta: 3 } }),
          row({ key: 'same', rank: 3, rankChange: { type: 'same' } }),
          row({ key: 'new', rank: 4, rankChange: { type: 'new' } }),
        ],
      });
      const cells = [...container.querySelectorAll('.tgs-rank-table tbody tr .tgs-rank-cell')];
      expect(cells[0].querySelector('.is-up').textContent).toBe('▲6');
      expect(cells[1].querySelector('.is-down').textContent).toBe('▼3');
      expect(cells[2].querySelector('.is-same').textContent).toBe('−');
      expect(cells[3].querySelector('.is-new').textContent).toBe('NEW');
    });

    it('비교할 어제 데이터가 없으면(rankChange: null) 배지를 아예 표시하지 않는다', async () => {
      const { container } = await renderRanking({ monthly: [row({ rankChange: null })] });
      const cell = container.querySelector('.tgs-rank-table tbody tr .tgs-rank-cell');
      expect(cell.querySelector('.tgs-rank-change')).toBeNull();
    });
  });
});
