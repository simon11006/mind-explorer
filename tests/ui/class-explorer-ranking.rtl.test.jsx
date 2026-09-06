// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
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

const fetchExplorerRankingsWithChanges = vi.fn();
vi.mock('../../src/data/class-explorer-ranking-repository.js', () => ({
  fetchExplorerRankingsWithChanges: (...args) => fetchExplorerRankingsWithChanges(...args),
}));

import { ClassExplorerRanking } from '../../src/ui/student-home/ClassExplorerRanking.jsx';

afterEach(cleanup);

const identity = { school: '한국초', grade: '4', class: '1' };

function row(overrides = {}) {
  return {
    key: 'k', school: '한국초', grade: '4', class: '1', number: '1', name: '권율',
    totalXp: 10, rank: 1, levelInfo: { level: 1, icon: '🐣', title: '탐험 새싹' },
    ...overrides,
  };
}

async function renderRanking(rankings, props = {}) {
  fetchExplorerRankingsWithChanges.mockResolvedValue(rankings);
  const utils = render(<ClassExplorerRanking identity={identity} currentNumber="1" onClose={vi.fn()} {...props} />);
  await act(async () => {});
  return utils;
}

describe('ClassExplorerRanking — 이달의 순위 탭', () => {
  it('탭 4개를 이달의 순위부터 순서대로 보여주고, 기본 화면은 이달의 순위다', async () => {
    const { container } = await renderRanking({
      class: [], grade: [], school: [],
      monthly: [row({ name: '권율' })],
    });

    const tabs = [...container.querySelectorAll('.sh-ranking-tabs button')].map((b) => b.textContent);
    expect(tabs).toEqual(['이달의 순위', '우리 반', '학년 전체', '학교 전체']);
    expect(container.querySelector('.sh-ranking-tabs button.is-active')?.textContent).toBe('이달의 순위');
    expect(container.textContent).toContain('권율');
  });

  it('탭을 눌러 우리 반 누적 순위로 바꿀 수 있다', async () => {
    const { container } = await renderRanking({
      class: [row({ name: '지우' })],
      grade: [], school: [], monthly: [row({ name: '권율' })],
    });

    fireEvent.click([...container.querySelectorAll('.sh-ranking-tabs button')].find((b) => b.textContent === '우리 반'));
    expect(container.textContent).toContain('지우');
    expect(container.textContent).not.toContain('권율');
  });

  it('이달의 순위와 우리 반은 반 전체를 자르지 않고 다 보여준다', async () => {
    const many = Array.from({ length: 15 }, (_, i) => row({ key: `k${i}`, name: `학생${i}`, number: String(i + 1), rank: i + 1 }));
    const { container } = await renderRanking({ class: many, grade: [], school: [], monthly: many });
    expect(container.querySelectorAll('.sh-ranking-list li')).toHaveLength(15);
    expect(container.querySelector('.sh-ranking-limit-note')).toBeNull();
  });

  it('학년 전체·학교 전체는 상위 10명만 보여주고 안내 문구를 남긴다', async () => {
    const many = Array.from({ length: 15 }, (_, i) => row({ key: `k${i}`, name: `학생${i}`, number: String(i + 1), rank: i + 1 }));
    const { container } = await renderRanking({ class: [], grade: many, school: [], monthly: [] });
    fireEvent.click([...container.querySelectorAll('.sh-ranking-tabs button')].find((b) => b.textContent === '학년 전체'));
    expect(container.querySelectorAll('.sh-ranking-list li')).toHaveLength(10);
    expect(container.querySelector('.sh-ranking-limit-note')).toBeTruthy();
  });

  it('이번 달 기록이 없으면 전용 안내 문구를 보여준다', async () => {
    const { container } = await renderRanking({ class: [], grade: [], school: [], monthly: [] });
    expect(container.textContent).toContain('이번 달엔 아직 탐험 기록이 없어요.');
  });

  it('이달의 순위 탭에서는 이번 달 XP만 합산한다는 안내를 보여준다', async () => {
    const { container } = await renderRanking({ class: [], grade: [], school: [], monthly: [row()] });
    expect(container.querySelector('.sh-ranking-note')?.textContent).toContain('이번 달에 쌓은');
  });

  // 2026-09-06 요청: "전날 6등이었는데 떨어졌으면 ↓와 함께 6이 보이면 좋겠다"
  describe('전일 대비 순위 변동 배지', () => {
    it('나의 순위와 목록 둘 다 상승/하락 배지를 보여준다', async () => {
      const { container } = await renderRanking({
        class: [], grade: [], school: [],
        monthly: [
          row({ key: 'me', number: '1', name: '권율', rank: 2, rankChange: { type: 'up', delta: 6 } }),
          row({ key: 'other', number: '2', name: '지우', rank: 3, rankChange: { type: 'down', delta: 2 } }),
        ],
      });
      expect(container.querySelector('.sh-ranking-mine .sh-rank-change').textContent).toBe('▲6');
      const items = [...container.querySelectorAll('.sh-ranking-list li')];
      expect(items[0].querySelector('.sh-rank-change').textContent).toBe('▲6');
      expect(items[1].querySelector('.sh-rank-change').textContent).toBe('▼2');
    });

    it('비교할 어제 데이터가 없으면(rankChange: null) 배지를 표시하지 않는다', async () => {
      const { container } = await renderRanking({
        class: [], grade: [], school: [], monthly: [row({ rankChange: null })],
      });
      expect(container.querySelector('.sh-rank-change')).toBeNull();
    });
  });
});
