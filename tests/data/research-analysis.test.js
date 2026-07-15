import { describe, expect, it } from 'vitest';
import {
  exactWilcoxonSignedRank, pairedNumericResult, holmAdjust, exactMcNemar,
  buildBigFiveResults, buildRelationshipResults, buildQualitativeResults,
  buildBigFiveReliability,
} from '../../src/data/research-analysis.js';

describe('research analysis engine', () => {
  it('uses the exact signed-rank distribution for a small paired sample', () => {
    const result = exactWilcoxonSignedRank([1, 2, 3]);
    expect(result.W).toBe(0);
    expect(result.p).toBe(0.25);
    expect(result.rankBiserial).toBe(1);
  });

  it('returns bootstrap CI and exact test metadata for numeric pairs', () => {
    const result = pairedNumericResult({
      key: 'x', label: '지표', family: 'core',
      pairs: [1, 2, 3, 4].map((pre) => ({ pre, post: pre + 2 })),
    });
    expect(result.testName).toContain('정확 Wilcoxon');
    expect(result.ciLow).toBe(2);
    expect(result.ciHigh).toBe(2);
  });

  it('applies monotonic Holm adjustment', () => {
    const rows = [{ rawP: 0.01 }, { rawP: 0.03 }, { rawP: 0.04 }].map((row, index) => ({ ...row, key: index }));
    holmAdjust(rows);
    expect(rows.map((row) => row.adjustedP)).toEqual([0.03, 0.06, 0.06]);
  });

  it('calculates the exact McNemar p value from discordant pairs', () => {
    const result = exactMcNemar([true, true, true, true], [false, false, false, true]);
    expect(result).toMatchObject({ preOnly: 3, postOnly: 0, discordant: 3, p: 0.25 });
  });

  it('pairs Big Five scores by student and month', () => {
    const records = ['pre', 'post'].flatMap((period) => Array.from({ length: 3 }, (_, index) => ({
      studentNumber: index + 1, grade: 4, class: 1, timestamp: period === 'pre' ? '2026-03-01' : '2026-07-01',
      scores: { extraversion: period === 'pre' ? 2 + index : 3 + index, agreeableness: 3, conscientiousness: 3, neuroticism: 3, openness: 3 },
    })));
    const rows = buildBigFiveResults({ personalityTests: records, students: [], preMonth: '2026-03', postMonth: '2026-07', getMonthFromDate: (date) => date.slice(0, 7) });
    expect(rows.find((row) => row.key === 'big5-extraversion')).toMatchObject({ n: 3, preMean: 3, postMean: 4 });
  });

  it('reports reliability as unavailable when item responses are missing', () => {
    const reliability = buildBigFiveReliability({
      personalityTests: [{ studentNumber: 1, grade: 4, class: 1, timestamp: '2026-03-01', scores: {} }],
      students: [], preMonth: '2026-03', postMonth: '2026-07', getMonthFromDate: (date) => date.slice(0, 7),
    });
    expect(reliability[0]).toMatchObject({ preN: 0, postN: 0, preAlpha: null, postAlpha: null });
  });

  it('builds descriptive network and qualitative comparisons', () => {
    const students = [{ id: 'a', number: 1, name: 'A' }, { id: 'b', number: 2, name: 'B' }];
    const relationshipData = [
      { studentNumber: 1, month: '2026-03', choices: { play: ['b'], avoid: [] } },
      { studentNumber: 2, month: '2026-03', choices: { play: ['a'], avoid: [] } },
      { studentNumber: 1, month: '2026-07', choices: { play: ['b'], avoid: ['b'] } },
      { studentNumber: 2, month: '2026-07', choices: { play: [], avoid: [] } },
    ];
    const network = buildRelationshipResults({ students, relationshipData, preMonth: '2026-03', postMonth: '2026-07' });
    expect(network.rows.find((row) => row.key === 'reciprocity')).toMatchObject({ pre: 100, post: 0 });
    expect(network.rows.find((row) => row.key === 'avoid').post).toBe(1);

    const qualitative = buildQualitativeResults({
      sctTests: [{ date: '2026-03-01', analysis: { categoryStatus: { family: 'good' } } }],
      htpTests: [{ date: '2026-07-01', analysis: { comprehensive: {} } }],
      preMonth: '2026-03', postMonth: '2026-07', getMonthFromDate: (date) => date.slice(0, 7),
    });
    expect(qualitative.sct.domains[0].pre).toBe('양호 1명');
    expect(qualitative.htp.postAnalyzed).toBe(1);
  });
});
