// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent } from '@testing-library/react';

const mockHook = vi.hoisted(() => vi.fn());
vi.mock('../../src/ui/teacher-relationships/useRelationshipNetwork.js', () => ({
  useRelationshipNetwork: mockHook,
}));

import { RelationshipNetworkPanel } from '../../src/ui/teacher-relationships/RelationshipNetworkPanel.jsx';

afterEach(cleanup);

const CLASS_INFO = { school: '한국초', grade: '4', class: '1' };

const MODEL = {
  month: '2026-07',
  nodes: [
    { number: 1, name: '가나', participated: true, received: 2 },
    { number: 2, name: '다라', participated: true, received: 1 },
    { number: 3, name: '마바', participated: true, received: 1 },
    { number: 4, name: '사아', participated: false, received: 0 },
  ],
  pairs: [
    { source: 1, target: 2, kind: 'positive', mutual: true, types: ['play'] },
    { source: 2, target: 1, kind: 'positive', mutual: true, types: ['play'] },
    { source: 3, target: 1, kind: 'positive', mutual: false, types: ['study'] },
    { source: 1, target: 4, kind: 'avoid', mutual: false, reason: '놀려요' },
  ],
  stats: {
    totalCount: 4,
    participatedCount: 3,
    mutualPairCount: 1,
    avoidCount: 1,
    popularTop: [{ number: 1, name: '가나', received: 2 }],
    unchosen: [{ number: 4, name: '사아' }],
  },
};

function hookState(overrides = {}) {
  return {
    loading: false,
    error: '',
    enabled: true,
    months: ['2026-07', '2026-06'],
    month: '2026-07',
    prevMonth: '2026-06',
    model: MODEL,
    prevModel: { ...MODEL, stats: { ...MODEL.stats, mutualPairCount: 0 } },
    diff: { added: [{ source: 1, target: 2 }], removed: [{ source: 3, target: 2, kind: 'positive' }], keptCount: 2, hasPrev: true },
    refetch: vi.fn(),
    ...overrides,
  };
}

describe('RelationshipNetworkPanel (RTL)', () => {
  it('학급 정보가 없으면 렌더하지 않는다', () => {
    mockHook.mockReturnValue(hookState({ enabled: false }));
    const { container } = render(<RelationshipNetworkPanel classInfo={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('월 선택과 관계망 SVG, 통계를 렌더한다', () => {
    mockHook.mockReturnValue(hookState());
    const { container } = render(<RelationshipNetworkPanel classInfo={CLASS_INFO} />);

    expect(container.textContent).toContain('관계망 분석');
    const select = container.querySelector('.rnp-month select');
    expect([...select.options].map((o) => o.value)).toEqual(['2026-07', '2026-06']);
    expect(container.querySelector('svg.rnp-svg')).toBeTruthy();
    // 노드 4개(text 번호 포함), 간선 path 존재
    expect(container.querySelectorAll('svg circle').length).toBe(4);
    expect(container.querySelectorAll('svg path').length).toBeGreaterThanOrEqual(3);
    expect(container.textContent).toContain('3 / 4명');
    expect(container.textContent).toContain('1쌍');
    expect(container.textContent).toContain('사아');
    expect(container.textContent).toContain('가나');
  });

  it('전월과 비교 체크 시 변화 범례와 증감이 표시된다', () => {
    mockHook.mockReturnValue(hookState());
    const { container } = render(<RelationshipNetworkPanel classInfo={CLASS_INFO} />);

    fireEvent.click(container.querySelector('.rnp-compare input'));
    expect(container.textContent).toContain('새로 생긴 관계');
    expect(container.textContent).toContain('사라진 관계');
    expect(container.textContent).toContain('+1');
    expect(container.textContent).toContain('−1');
  });

  it('결과가 없으면 안내 문구를 보여준다', () => {
    mockHook.mockReturnValue(hookState({ months: [], month: null, model: null, prevModel: null, diff: null }));
    const { container } = render(<RelationshipNetworkPanel classInfo={CLASS_INFO} />);
    expect(container.textContent).toContain('아직 교우관계 검사 결과가 없습니다');
  });
});
