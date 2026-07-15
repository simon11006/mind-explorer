import { describe, it, expect } from 'vitest';
import {
  availableMonths,
  buildNetworkModel,
  compareNetworkModels,
  diffPairs,
} from '../../src/data/relationship-network.js';

const STUDENTS = [
  { id: 'doc1', number: 1, name: '가나' },
  { id: 'doc2', number: 2, name: '다라' },
  { id: 'doc3', number: 3, name: '마바' },
  { id: 'doc4', number: 4, name: '사아' },
];

function result(number, month, choices) {
  return { studentId: `한국초_4_1_${number}`, studentNumber: number, month, choices };
}

describe('relationship-network: availableMonths', () => {
  it('중복 없이 최신순으로 정렬한다', () => {
    const months = availableMonths([
      { month: '2026-05' }, { month: '2026-07' }, { month: '2026-05' }, { month: '2026-06' },
    ]);
    expect(months).toEqual(['2026-07', '2026-06', '2026-05']);
  });
});

describe('relationship-network: compareNetworkModels', () => {
  const comparisonModel = {
    nodes: [
      { number: 1, name: '가나', received: 1 },
      { number: 2, name: '다라', received: 2 },
      { number: 3, name: '마바', received: 0 },
    ],
    pairs: [
      { source: 1, target: 2, kind: 'positive' },
      { source: 2, target: 1, kind: 'positive' },
      { source: 1, target: 3, kind: 'avoid' },
    ],
    stats: { participatedCount: 3, mutualPairCount: 1, avoidCount: 1, unchosen: [{ number: 3, name: '마바' }] },
  };
  const baseModel = {
    nodes: [
      { number: 1, name: '가나', received: 3 },
      { number: 2, name: '다라', received: 1 },
      { number: 3, name: '마바', received: 1 },
    ],
    pairs: [
      { source: 1, target: 2, kind: 'positive' },
      { source: 3, target: 1, kind: 'positive' },
    ],
    stats: { participatedCount: 3, mutualPairCount: 0, avoidCount: 0, unchosen: [] },
  };
  const diff = diffPairs(baseModel.pairs, comparisonModel.pairs);

  it('같은 지표를 두 달 값과 변화량으로 정리한다', () => {
    const comparison = compareNetworkModels(baseModel, comparisonModel, diff);
    expect(comparison.metrics.find((metric) => metric.key === 'positive')).toMatchObject({ comparisonValue: 2, baseValue: 2, delta: 0 });
    expect(comparison.metrics.find((metric) => metric.key === 'avoid')).toMatchObject({ comparisonValue: 1, baseValue: 0, delta: -1, trend: 'good' });
    expect(comparison.gained[0]).toMatchObject({ number: 1, delta: 2 });
    expect(comparison.declined[0]).toMatchObject({ number: 2, delta: -1 });
    expect(comparison.reconnected.map((student) => student.number)).toEqual([3]);
    expect(comparison.addedRelationships).toEqual(['3번 마바 → 1번 가나']);
    expect(comparison.removedRelationships).toEqual(['2번 다라 → 1번 가나']);
  });
});

describe('relationship-network: buildNetworkModel', () => {
  const results = [
    result(1, '2026-07', { study: ['doc2'], play: ['doc2', 'doc3'], avoid: ['doc4'], avoidReasons: { doc4: '놀려요' } }),
    result(2, '2026-07', { play: ['doc1'], trust: ['none'] }),
    result(3, '2026-07', { support: ['doc1'] }),
    result(4, '2026-07', {}),
  ];

  it('로스터를 노드로, 선택을 페어 간선으로 만든다', () => {
    const model = buildNetworkModel({ students: STUDENTS, results, month: '2026-07' });

    expect(model.nodes.map((n) => n.number)).toEqual([1, 2, 3, 4]);
    expect(model.nodes[0].participated).toBe(true);
    expect(model.nodes[3].participated).toBe(true);

    // 1↔2, 1↔3 상호(방향 간선 4개). 1→4는 avoid.
    const mutual = model.pairs.filter((p) => p.mutual && p.kind === 'positive');
    expect(mutual.length).toBe(4);
    const avoid = model.pairs.filter((p) => p.kind === 'avoid');
    expect(avoid).toHaveLength(1);
    expect(avoid[0]).toMatchObject({ source: 1, target: 4, reason: '놀려요', mutual: false });
  });

  it('서로를 어려워하는 상호 기피는 mutual로 표시한다', () => {
    const model = buildNetworkModel({
      students: STUDENTS,
      results: [
        result(1, '2026-07', { avoid: ['doc2'] }),
        result(2, '2026-07', { avoid: ['doc1', 'doc3'] }),
        result(3, '2026-07', {}),
      ],
      month: '2026-07',
    });
    const avoid = model.pairs.filter((p) => p.kind === 'avoid');
    expect(avoid.find((p) => p.source === 1 && p.target === 2)?.mutual).toBe(true);
    expect(avoid.find((p) => p.source === 2 && p.target === 1)?.mutual).toBe(true);
    expect(avoid.find((p) => p.source === 2 && p.target === 3)?.mutual).toBe(false);
  });

  it("'none'과 로스터 밖 선택은 무시한다", () => {
    const model = buildNetworkModel({
      students: STUDENTS,
      results: [result(1, '2026-07', { trust: ['none', 'ghost-doc'] })],
      month: '2026-07',
    });
    expect(model.pairs).toHaveLength(0);
  });

  it('다른 달 결과는 제외한다', () => {
    const model = buildNetworkModel({ students: STUDENTS, results, month: '2026-06' });
    expect(model.pairs).toHaveLength(0);
    expect(model.stats.participatedCount).toBe(0);
  });

  it('통계: 참여/상호쌍/선택 못 받은 학생/인기 순위', () => {
    const model = buildNetworkModel({ students: STUDENTS, results, month: '2026-07' });
    expect(model.stats.totalCount).toBe(4);
    expect(model.stats.participatedCount).toBe(4);
    expect(model.stats.mutualPairCount).toBe(2);
    expect(model.stats.avoidCount).toBe(1);
    // 받은 긍정 선택: 1←(2,3)=2, 2←1, 3←1, 4←0
    expect(model.stats.popularTop[0]).toMatchObject({ number: 1, received: 2 });
    // 선택 못 받은 학생(긍정 in-degree 0): 4번
    expect(model.stats.unchosen.map((s) => s.number)).toEqual([4]);
  });
  it('excludes a later transfer student from months before their first response', () => {
    const model = buildNetworkModel({
      students: STUDENTS,
      results: [
        result(1, '2026-03', { play: ['doc2'] }),
        result(2, '2026-03', { play: ['doc1'] }),
        result(3, '2026-07', { play: ['doc1'] }),
      ],
      month: '2026-03',
    });

    expect(model.nodes.map((node) => node.number)).toEqual([1, 2]);
    expect(model.stats.unchosen.map((node) => node.number)).not.toContain(3);
    expect(model.stats.unchosen.map((node) => node.number)).not.toContain(4);
  });

  it('marks a later transfer student separately instead of treating their first votes as a gain', () => {
    const history = [
      result(1, '2026-03', { play: ['doc2'] }),
      result(2, '2026-03', { play: ['doc1'] }),
      result(1, '2026-07', { play: ['doc3'] }),
      result(2, '2026-07', { play: ['doc3'] }),
      result(3, '2026-07', { play: ['doc1'] }),
    ];
    const current = buildNetworkModel({ students: STUDENTS, results: history, month: '2026-07' });
    const previous = buildNetworkModel({ students: STUDENTS, results: history, month: '2026-03' });
    const comparison = compareNetworkModels(current, previous, diffPairs(current.pairs, previous.pairs));

    expect(comparison.transferStudents).toMatchObject([{ number: 3, firstResponseMonth: '2026-07', received: 2 }]);
    expect(comparison.gained.map((student) => student.number)).not.toContain(3);
    expect(comparison.addedRelationships.some((label) => label.includes('3번'))).toBe(false);
  });
});

describe('relationship-network: diffPairs (월별 변화)', () => {
  const prev = [
    { source: 1, target: 2, kind: 'positive', mutual: true },
    { source: 1, target: 3, kind: 'positive', mutual: false },
  ];
  const cur = [
    { source: 1, target: 2, kind: 'positive', mutual: true },
    { source: 2, target: 4, kind: 'positive', mutual: false },
  ];

  it('새로 생긴/사라진/유지된 관계를 구분한다', () => {
    const diff = diffPairs(cur, prev);
    expect(diff.added).toHaveLength(1);
    expect(diff.added[0]).toMatchObject({ source: 2, target: 4 });
    expect(diff.removed).toHaveLength(1);
    expect(diff.removed[0]).toMatchObject({ source: 1, target: 3 });
    expect(diff.keptCount).toBe(1);
  });

  it('전월 데이터가 없으면 전부 kept 취급(비교 없음)', () => {
    const diff = diffPairs(cur, null);
    expect(diff.added).toHaveLength(0);
    expect(diff.removed).toHaveLength(0);
    expect(diff.keptCount).toBe(2);
  });
});
