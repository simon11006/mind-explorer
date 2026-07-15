import { describe, expect, it } from 'vitest';
import { buildMonthlyRelationshipTrend, buildRelationshipChangeNarrative } from '../../src/ui/teacher-relationship/relationshipMonthlyTrend.js';

describe('relationship monthly trend', () => {
  it('summarizes one student response for each recorded month', () => {
    const trend = buildMonthlyRelationshipTrend([
      { month: '2026-05', choices: { play: ['a', 'b'], avoid: ['c'], avoidReasons: { c: 'x' } } },
      { month: '2026-06', choices: { trust: ['a'], support: ['b'], avoid: [] } },
    ]);

    expect(trend).toEqual([
      { month: '2026-05', positive: 2, avoid: 1, categories: { 놀이: 2 }, friendCategories: { a: ['놀이'], b: ['놀이'] } },
      { month: '2026-06', positive: 2, avoid: 0, categories: { 신뢰: 1, 지지: 1 }, friendCategories: { a: ['신뢰'], b: ['지지'] } },
    ]);
    expect(buildRelationshipChangeNarrative(trend)).toContain('a, b');
  });

  it('explains retained, newly connected, and less visible friends in a single narrative', () => {
    const trend = buildMonthlyRelationshipTrend([
      { month: '2026-03', choices: { play: ['a', 'b'] } },
      { month: '2026-04', choices: { play: ['a', 'd'] } },
      { month: '2026-07', choices: { play: ['a', 'c'] } },
    ], { a: '장이수', b: '이호준', c: '윤하', d: '이예준' });

    const narrative = buildRelationshipChangeNarrative(trend);
    expect(narrative).toContain('2026-04');
    expect(narrative).toContain('장이수');
    expect(narrative).toContain('윤하');
    expect(narrative).toContain('이호준');
  });
});
