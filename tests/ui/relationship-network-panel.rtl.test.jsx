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
    popularTop: [
      { number: 1, name: '가나', received: 2 },
      { number: 2, name: '다라', received: 1 },
      { number: 3, name: '마바', received: 1 },
    ],
    unchosen: [{ number: 4, name: '사아' }],
  },
};

const COMPARISON_MODEL = {
  ...MODEL,
  month: '2026-06',
  nodes: MODEL.nodes.map((node) => ({
    ...node,
    received: node.number === 1 || node.number === 4 ? 1 : node.number === 2 ? 3 : 0,
  })),
  pairs: [
    { source: 1, target: 2, kind: 'positive', mutual: true, types: ['play'] },
    { source: 2, target: 1, kind: 'positive', mutual: true, types: ['play'] },
    { source: 3, target: 2, kind: 'positive', mutual: false, types: ['study'] },
  ],
  stats: {
    ...MODEL.stats,
    mutualPairCount: 0,
    avoidCount: 0,
    popularTop: [
      { number: 2, name: '다라', received: 3 },
      { number: 1, name: '가나', received: 1 },
      { number: 4, name: '사아', received: 1 },
    ],
    unchosen: [{ number: 3, name: '마바' }],
  },
};

function hookState(overrides = {}) {
  return {
    loading: false,
    error: '',
    enabled: true,
    months: ['2026-07', '2026-06', '2026-05'],
    month: '2026-07',
    comparisonMonth: null,
    model: MODEL,
    comparisonModel: null,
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
    expect([...select.options].map((o) => o.value)).toEqual(['2026-07', '2026-06', '2026-05']);
    expect(container.querySelector('svg.rnp-svg')).toBeTruthy();
    // 노드 4개(text 번호 포함), 간선 path 존재
    expect(container.querySelectorAll('svg circle').length).toBe(4);
    expect(container.querySelectorAll('svg path').length).toBeGreaterThanOrEqual(3);
    expect(container.textContent).toContain('3 / 4명');
    expect(container.textContent).toContain('1쌍');
    expect(container.textContent).toContain('사아');
    expect(container.textContent).toContain('가나');
  });

  it('비교 달을 직접 선택하면 좌우 지표와 학생·관계 변화가 표시된다', () => {
    mockHook.mockImplementation((_classInfo, _selectedMonth, comparisonMonth) => hookState({
      comparisonMonth: comparisonMonth || null,
      comparisonModel: comparisonMonth ? COMPARISON_MODEL : null,
    }));
    const { container } = render(<RelationshipNetworkPanel classInfo={CLASS_INFO} />);

    const comparisonSelect = container.querySelector('.rnp-comparison-month select');
    expect([...comparisonSelect.options].map((option) => option.value)).toEqual(['', '2026-06', '2026-05']);
    fireEvent.change(comparisonSelect, { target: { value: '2026-06' } });

    expect(container.textContent).toContain('2026년 6월에서 2026년 7월까지');
    expect(container.textContent).toContain('비교 달');
    expect(container.textContent).toContain('기준 달');
    expect(container.textContent).toContain('긍정 선택 관계');
    expect(container.textContent).toContain('비교 달 → 기준 달 선택 관계 변화');
    expect(container.textContent).toContain('새로 생긴 선택1건');
    expect(container.textContent).toContain('사라진 선택1건');
    const studentComparisons = container.querySelectorAll('.rnp-month-student-comparison');
    expect(studentComparisons).toHaveLength(2);
    const popularMonths = studentComparisons[0].querySelectorAll('section');
    expect(popularMonths[0].textContent).toContain('비교 달 2026년 6월');
    expect(popularMonths[0].textContent).toContain('2번 다라3표');
    expect(popularMonths[0].textContent).toContain('4번 사아1표');
    expect(popularMonths[1].textContent).toContain('기준 달 2026년 7월');
    expect(popularMonths[1].textContent).toContain('1번 가나2표');
    const unchosenMonths = studentComparisons[1].querySelectorAll('section');
    expect(unchosenMonths[0].textContent).toContain('3번 마바');
    expect(unchosenMonths[1].textContent).toContain('4번 사아');
    expect(container.textContent).toContain('선택이 늘어난 학생');
    expect(container.textContent).toContain('새로 생긴 관계');
    expect(container.textContent).toContain('사라진 관계');
    expect(container.textContent).toContain('새로 생긴 관계');
    expect(container.textContent).toContain('+1');
    expect(container.textContent).toContain('−1');
  });

  it('결과가 없으면 안내 문구를 보여준다', () => {
    mockHook.mockReturnValue(hookState({ months: [], month: null, model: null, comparisonModel: null, diff: null }));
    const { container } = render(<RelationshipNetworkPanel classInfo={CLASS_INFO} />);
    expect(container.textContent).toContain('아직 교우관계 검사 결과가 없습니다');
  });

  it('한쪽 선택/기피 간선에 방향 화살표(marker)가 붙는다', () => {
    mockHook.mockReturnValue(hookState());
    const { container } = render(<RelationshipNetworkPanel classInfo={CLASS_INFO} />);

    expect(container.querySelector('marker#rnp-arrow-oneway')).toBeTruthy();
    const arrowPaths = [...container.querySelectorAll('svg path[marker-end]')];
    // 한쪽 선택(3→1) 1개 + 기피(1→4) 1개
    expect(arrowPaths.length).toBe(2);
    // 상호 간선에는 화살표가 없다(svg 직계 간선만 — defs 안 화살촉 path 제외)
    const markerless = [...container.querySelectorAll('svg > path')].filter((p) => !p.getAttribute('marker-end'));
    expect(markerless.length).toBe(2); // 1↔2 상호 방향 간선 2개
    expect(container.textContent).toContain('화살표 = 선택받은 친구');
  });

  it('학생 클릭 시 누가 누구를 선택했는지 요약이 고정 표시된다', () => {
    mockHook.mockReturnValue(hookState());
    const { container } = render(<RelationshipNetworkPanel classInfo={CLASS_INFO} />);

    const node1 = [...container.querySelectorAll('svg g')].find((g) => g.textContent.includes('가나'));
    fireEvent.click(node1);

    expect(container.textContent).toContain('1번 가나의 관계');
    expect(container.textContent).toContain('내가 선택한 친구');
    expect(container.textContent).toContain('나를 선택한 친구');
    expect(container.textContent).toContain('2번 다라'); // 내가 선택(상호)
    expect(container.textContent).toContain('3번 마바'); // 나를 선택
    expect(container.textContent).toContain('기피 관계');
    expect(container.textContent).toContain('4번 사아');

    // 마우스가 SVG를 떠나도(hover 해제) 클릭 고정이라 요약이 유지된다
    fireEvent.mouseLeave(container.querySelector('svg.rnp-svg'));
    expect(container.textContent).toContain('1번 가나의 관계');

    // 다시 클릭하면 고정 해제
    fireEvent.click(node1);
    expect(container.textContent).not.toContain('1번 가나의 관계');
  });

  it('포커스 상세는 오른쪽 패널(차트 옆)에 있고 선택 해제 버튼으로 닫을 수 있다', () => {
    mockHook.mockReturnValue(hookState());
    const { container } = render(<RelationshipNetworkPanel classInfo={CLASS_INFO} />);

    const node1 = [...container.querySelectorAll('svg g')].find((g) => g.textContent.includes('가나'));
    fireEvent.click(node1);

    // 차트는 rnp-chart-wrap에, 포커스 상세는 그 형제인 rnp-side에 위치 — 차트와 나란히,
    // 아래쪽이 아니다(2026-07-11 피드백: 상세가 아래에 있어 전체 관계망을 다시 보기 어려움).
    const chartWrap = container.querySelector('.rnp-chart-wrap');
    const side = container.querySelector('.rnp-side');
    expect(chartWrap.querySelector('.rnp-focus')).toBeNull();
    expect(side.querySelector('.rnp-focus')).toBeTruthy();
    expect(chartWrap.contains(side)).toBe(false);
    expect(side.contains(chartWrap)).toBe(false);

    const clearBtn = [...container.querySelectorAll('.rnp-focus-clear')].find((b) => b.textContent.includes('선택 해제'));
    expect(clearBtn).toBeTruthy();
    fireEvent.click(clearBtn);
    expect(container.querySelector('.rnp-focus')).toBeNull();
  });

  it('상호 기피는 빨간 실선으로 그려지고 범례에 서로 같이 놀고 싶지 않음이 표시된다', () => {
    const mutualAvoidModel = {
      ...MODEL,
      pairs: [
        ...MODEL.pairs,
        { source: 2, target: 3, kind: 'avoid', mutual: true, reason: '' },
        { source: 3, target: 2, kind: 'avoid', mutual: true, reason: '' },
      ],
    };
    mockHook.mockReturnValue(hookState({ model: mutualAvoidModel }));
    const { container } = render(<RelationshipNetworkPanel classInfo={CLASS_INFO} />);

    const solidRed = [...container.querySelectorAll('svg > path')]
      .filter((p) => p.getAttribute('stroke') === '#dc2626' && !p.getAttribute('marker-end') && !p.getAttribute('stroke-dasharray'));
    expect(solidRed.length).toBe(2); // 2↔3 상호 기피 방향 간선 2개
    expect(container.textContent).toContain('서로 같이 놀고 싶지 않음');
  });

  it('상호 기피가 없으면 범례에 서로 같이 놀고 싶지 않음이 없다', () => {
    mockHook.mockReturnValue(hookState());
    const { container } = render(<RelationshipNetworkPanel classInfo={CLASS_INFO} />);
    expect(container.textContent).not.toContain('서로 같이 놀고 싶지 않음');
  });

  it('포커스 시 한쪽 선택 간선이 방향 색(파랑=선택/주황=피선택)으로 바뀌고 색 안내가 뜬다', () => {
    mockHook.mockReturnValue(hookState());
    const { container } = render(<RelationshipNetworkPanel classInfo={CLASS_INFO} />);

    // 1번(가나) 포커스: 3→1 한쪽 선택은 "가나를 선택한" 주황(in) 선이 된다
    const node1 = [...container.querySelectorAll('svg g')].find((g) => g.textContent.includes('가나'));
    fireEvent.click(node1);

    const inEdge = container.querySelector('svg > path[marker-end="url(#rnp-arrow-in)"]');
    expect(inEdge).toBeTruthy();
    // 긍정 방향은 파랑 계열로 통일: out=진한 파랑(#2563eb), in=연한 파랑(#60a5fa)
    expect(inEdge.getAttribute('stroke')).toBe('#60a5fa');
    // 포커스 시 범례가 방향별 항목으로 바뀐다 (파랑=선택한, 주황=선택받은)
    expect(container.textContent).toContain('가나이(가) 선택한 친구');
    expect(container.textContent).toContain('가나을(를) 선택한 친구');

    // 3번(마바) 포커스: 같은 간선이 "마바가 선택한" 파랑(out) 선이 된다
    fireEvent.click(node1); // 해제
    const node3 = [...container.querySelectorAll('svg g')].find((g) => g.textContent.includes('마바'));
    fireEvent.click(node3);

    const outEdge = container.querySelector('svg > path[marker-end="url(#rnp-arrow-out)"]');
    expect(outEdge).toBeTruthy();
    expect(outEdge.getAttribute('stroke')).toBe('#2563eb');
  });
});
