import { describe, expect, it } from 'vitest';
import {
  giniCoefficient,
  classifySociometricStatus,
  computeAttentionNeeded,
  computeLeadershipDistribution,
  computeMutualSelection,
  computeConflictRisk,
} from '../../src/data/relationship-class-metrics.js';

// 헬퍼: 번호 목록 → 참여 노드
const nodes = (ids, gender = '남') => ids.map(id => ({ id, name: `${id}번`, gender, hasTestData: true }));
const link = (source, target, type) => ({ source, target, type });

describe('giniCoefficient', () => {
  it('returns 0 for perfectly equal distribution', () => {
    expect(giniCoefficient([2, 2, 2, 2])).toBeCloseTo(0, 5);
  });
  it('returns 0 when everything is zero', () => {
    expect(giniCoefficient([0, 0, 0])).toBe(0);
  });
  it('approaches high value when fully concentrated in one', () => {
    expect(giniCoefficient([0, 0, 0, 8])).toBeGreaterThan(0.7);
  });
  it('mid value when spread across half', () => {
    // 8 zeros + 8 fours → Gini 0.5
    expect(giniCoefficient([0,0,0,0,0,0,0,0,4,4,4,4,4,4,4,4])).toBeCloseTo(0.5, 2);
  });
});

describe('classifySociometricStatus (Coie–Dodge)', () => {
  it('flags a clearly rejected student (many avoid, no positive)', () => {
    // 1번: 아무도 긍정 안 함 + 여러명이 avoid → rejected
    const ns = nodes([1, 2, 3, 4, 5]);
    const ls = [
      // 2,3,4 가 서로 긍정 지명(평범)
      link(2, 3, 'play'), link(3, 2, 'play'), link(4, 5, 'play'), link(5, 4, 'play'),
      // 1번을 2,3,4 가 avoid
      link(2, 1, 'avoid'), link(3, 1, 'avoid'), link(4, 1, 'avoid'),
    ];
    const { students } = classifySociometricStatus(ns, ls);
    const s1 = students.find(s => s.id === 1);
    expect(s1.status).toBe('rejected');
    expect(s1.negCount).toBe(3);
  });

  it('flags a neglected student (no positive, no negative)', () => {
    const ns = nodes([1, 2, 3, 4, 5]);
    const ls = [
      link(2, 3, 'play'), link(3, 2, 'play'),
      link(2, 4, 'trust'), link(4, 2, 'trust'),
      link(3, 4, 'support'),
    ];
    // 5번: 아무 지명도 안 받음(긍정0/부정0) 나머지는 받음 → 5번 neglected
    const { students } = classifySociometricStatus(ns, ls);
    const s5 = students.find(s => s.id === 5);
    expect(s5.posCount).toBe(0);
    expect(s5.negCount).toBe(0);
    expect(s5.status).toBe('neglected');
  });

  it('counts a peer chosen in multiple positive categories only once', () => {
    const ns = nodes([1, 2]);
    const ls = [link(1, 2, 'play'), link(1, 2, 'trust'), link(1, 2, 'study')];
    const { students } = classifySociometricStatus(ns, ls);
    expect(students.find(s => s.id === 2).posCount).toBe(1); // 고유 지명자 1명
  });

  it('returns all average when variance is zero', () => {
    const ns = nodes([1, 2, 3]);
    const ls = []; // 아무 지명 없음 → 모두 0, sd=0
    const { counts } = classifySociometricStatus(ns, ls);
    expect(counts.average).toBe(3);
    expect(counts.rejected).toBe(0);
    expect(counts.neglected).toBe(0);
  });
});

describe('computeAttentionNeeded', () => {
  it('sums rejected + neglected', () => {
    const ns = nodes([1, 2, 3, 4, 5, 6]);
    const ls = [
      // 2,3,4,5 평범한 상호 긍정
      link(2, 3, 'play'), link(3, 2, 'play'), link(4, 5, 'play'), link(5, 4, 'play'),
      // 1번 거부(여러명 avoid)
      link(2, 1, 'avoid'), link(3, 1, 'avoid'), link(4, 1, 'avoid'),
      // 6번은 아무것도 못받음 → 방치
    ];
    const res = computeAttentionNeeded(ns, ls);
    expect(res.count).toBe(res.rejected + res.neglected);
    expect(res.count).toBeGreaterThanOrEqual(1);
  });
});

describe('computeLeadershipDistribution', () => {
  it('reports 측정불가 when no leader nominations', () => {
    const res = computeLeadershipDistribution(nodes([1, 2, 3]), [link(1, 2, 'play')]);
    expect(res.level).toBe('측정불가');
  });

  it('high distribution when leadership spread evenly across many', () => {
    // 8명에게 고르게 리더 지명 → 분산 높음
    const ns = nodes([1, 2, 3, 4, 5, 6, 7, 8]);
    const ls = [];
    // 각자 다음 사람을 리더로 (원형) → 모두 1표씩 = 완전 균등
    for (let i = 0; i < 8; i++) ls.push(link(ns[i].id, ns[(i + 1) % 8].id, 'leader'));
    const res = computeLeadershipDistribution(ns, ls);
    expect(res.gini).toBeCloseTo(0, 5);
    expect(res.level).toBe('높음');
  });

  it('low distribution when leadership monopolized by one', () => {
    const ns = nodes([1, 2, 3, 4, 5, 6, 7, 8]);
    // 2~8 전원이 1번만 리더로 지명
    const ls = ns.slice(1).map(n => link(n.id, 1, 'leader'));
    const res = computeLeadershipDistribution(ns, ls);
    expect(res.level).toBe('낮음');
    expect(res.distribution).toBeLessThan(0.25);
  });
});

describe('computeMutualSelection (reciprocity)', () => {
  it('measures reciprocity among tied positive dyads only', () => {
    const ns = nodes([1, 2, 3]);
    const ls = [
      link(1, 2, 'play'), link(2, 1, 'play'), // 상호
      link(2, 3, 'trust'),                     // 일방
    ];
    const res = computeMutualSelection(ns, ls);
    expect(res.tiedDyads).toBe(2);
    expect(res.mutualDyads).toBe(1);
    expect(res.reciprocity).toBeCloseTo(0.5, 5);
  });

  it('excludes avoid links entirely (avoid↔avoid is not mutual selection)', () => {
    const ns = nodes([1, 2]);
    const ls = [link(1, 2, 'avoid'), link(2, 1, 'avoid')];
    const res = computeMutualSelection(ns, ls);
    expect(res.level).toBe('측정불가'); // 긍정 관계 0
  });

  it('does not double-count multiple positive categories between same pair', () => {
    const ns = nodes([1, 2]);
    const ls = [link(1, 2, 'play'), link(1, 2, 'trust'), link(2, 1, 'study')];
    const res = computeMutualSelection(ns, ls);
    expect(res.tiedDyads).toBe(1);
    expect(res.mutualDyads).toBe(1);
  });
});

describe('computeConflictRisk', () => {
  it('low when no rejection and no mutual avoidance', () => {
    const ns = nodes([1, 2, 3, 4]);
    const ls = [link(1, 2, 'play'), link(2, 1, 'play'), link(3, 4, 'trust'), link(4, 3, 'trust')];
    const res = computeConflictRisk(ns, ls);
    expect(res.level).toBe('낮음');
    expect(res.mutualAntipathy).toBe(0);
  });

  it('counts mutual antipathy pairs and raises level', () => {
    const ns = nodes([1, 2, 3, 4, 5]);
    const ls = [
      link(1, 2, 'avoid'), link(2, 1, 'avoid'), // 상호 회피 1쌍
      link(3, 4, 'avoid'), link(4, 3, 'avoid'), // 상호 회피 2쌍
    ];
    const res = computeConflictRisk(ns, ls);
    expect(res.mutualAntipathy).toBe(2);
    expect(res.level).toBe('높음'); // mutualAntipathy >= 2
  });

  it('returns the actual mutual-avoid pairs with student identities', () => {
    const ns = [
      { id: 1, name: '김철수', hasTestData: true },
      { id: 2, name: '이영희', hasTestData: true },
      { id: 3, name: '박민수', hasTestData: true },
    ];
    const ls = [
      link(1, 2, 'avoid'), link(2, 1, 'avoid'), // 상호 회피
      link(3, 1, 'avoid'),                       // 일방적 회피
    ];
    const res = computeConflictRisk(ns, ls);
    expect(res.mutualPairs).toHaveLength(1);
    const ids = [res.mutualPairs[0].a.id, res.mutualPairs[0].b.id].sort();
    expect(ids).toEqual(['1', '2']);
    expect(res.mutualPairs[0].a.label).toMatch(/김철수|이영희/);
    expect(res.onewayPairs).toHaveLength(1);
    expect(res.onewayPairs[0].from.id).toBe('3');
    expect(res.onewayPairs[0].to.id).toBe('1');
  });
});
