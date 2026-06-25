import { describe, it, expect } from 'vitest';
import {
  getCurrentQuarter, filterDataByQuarter, getRiskLevelText, getRiskLevelFromScore, getScoreLevel,
  getRiskLevelColor, getRiskLevelDescription, getScoreColor, calculateComprehensiveScore,
  generateScoreExplanation, calculateComprehensiveScoreFromDomains, extractDomainScores,
} from '../../src/data/comprehensive-score.js';

describe('getCurrentQuarter', () => {
  it('maps each month to its quarter (1-4)', () => {
    expect(getCurrentQuarter(new Date(2026, 3, 1))).toBe(1); // April
    expect(getCurrentQuarter(new Date(2026, 6, 1))).toBe(2); // July
    expect(getCurrentQuarter(new Date(2026, 9, 1))).toBe(3); // October
    expect(getCurrentQuarter(new Date(2026, 0, 1))).toBe(4); // January
    expect(getCurrentQuarter(new Date(2026, 11, 1))).toBe(4); // December
  });
});

describe('filterDataByQuarter', () => {
  const data = [
    { date: '2026-04-10' }, // Q1
    { date: '2026-07-10' }, // Q2
    { completedAt: '2026-10-10' }, // Q3
  ];

  it('returns all data unchanged for "all"', () => {
    expect(filterDataByQuarter(data, 'all')).toEqual(data);
  });

  it('filters items whose date falls in the given quarter', () => {
    expect(filterDataByQuarter(data, 1)).toEqual([{ date: '2026-04-10' }]);
  });

  it('falls back to completedAt when date is missing', () => {
    expect(filterDataByQuarter(data, 3)).toEqual([{ completedAt: '2026-10-10' }]);
  });
});

describe('risk level helpers', () => {
  it('getRiskLevelFromScore maps scores to the correct 5-tier band', () => {
    expect(getRiskLevelFromScore(10)).toBe('excellent');
    expect(getRiskLevelFromScore(9)).toBe('excellent');
    expect(getRiskLevelFromScore(8)).toBe('good');
    expect(getRiskLevelFromScore(7)).toBe('good');
    expect(getRiskLevelFromScore(6)).toBe('normal');
    expect(getRiskLevelFromScore(5)).toBe('normal');
    expect(getRiskLevelFromScore(4)).toBe('attention');
    expect(getRiskLevelFromScore(3)).toBe('attention');
    expect(getRiskLevelFromScore(2)).toBe('danger');
    expect(getRiskLevelFromScore(1)).toBe('danger');
  });

  it('getScoreLevel is an alias for getRiskLevelFromScore', () => {
    expect(getScoreLevel(9)).toBe('excellent');
  });

  it('getRiskLevelText/Color/Description return the matching info, with fallbacks for unknown levels', () => {
    expect(getRiskLevelText('danger')).toBe('집중 지원');
    expect(getRiskLevelText('nonsense')).toBe('알 수 없음');
    expect(getRiskLevelColor('excellent')).toBe('#00BCD4');
    expect(getRiskLevelColor('nonsense')).toBe('#FFC107');
    expect(getRiskLevelDescription('good')).toContain('적절한 적응');
    expect(getRiskLevelDescription('nonsense')).toBe('');
  });

  it('getScoreColor maps scores to colors at each threshold', () => {
    expect(getScoreColor(9)).toBe('#8BC34A');
    expect(getScoreColor(7)).toBe('#AED581');
    expect(getScoreColor(5)).toBe('#FFC107');
    expect(getScoreColor(3)).toBe('#FF9800');
    expect(getScoreColor(1)).toBe('#F44336');
  });
});

describe('calculateComprehensiveScore', () => {
  it('weights HTP 60%/SCT 40% for low grades (<=4)', () => {
    const result = calculateComprehensiveScore({ grade: 3 }, { totalScore: 4 }, { totalScore: 8 });
    // base = 8*0.6 + 4*0.4 = 6.4, consistency diff = 4 -> weight 0.9 -> 5.76 -> round 6
    expect(result.score).toBe(6);
    expect(result.breakdown.evaluationMethod).toBe('HTP 중심 평가');
  });

  it('weights SCT 60%/HTP 40% for high grades (>4)', () => {
    const result = calculateComprehensiveScore({ grade: 6 }, { totalScore: 8 }, { totalScore: 8 });
    // base = 8*0.6 + 8*0.4 = 8, diff=0 -> weight 1.1 -> 8.8 -> round 9
    expect(result.score).toBe(9);
    expect(result.breakdown.evaluationMethod).toBe('SCT 중심 평가');
  });

  it('caps the score at 3 when either test reports a "danger" risk level', () => {
    const result = calculateComprehensiveScore(
      { grade: 5 }, { totalScore: 9, riskLevel: 'danger' }, { totalScore: 9 },
    );
    expect(result.score).toBeLessThanOrEqual(3);
  });

  it('caps the base score at 5 when either test reports an "attention" risk level (before consistency weighting)', () => {
    // base score is capped to 5, but consistency weight (1.1 for a perfect match) can still
    // push the rounded final score slightly above 5 -- the cap applies to baseScore, not finalScore.
    const result = calculateComprehensiveScore(
      { grade: 5 }, { totalScore: 9, riskLevel: 'attention' }, { totalScore: 9 },
    );
    expect(result.breakdown.baseScore).toBeLessThanOrEqual(5);
  });

  it('defaults missing analyses to a score of 5', () => {
    const result = calculateComprehensiveScore({ grade: 4 }, null, null);
    expect(result.breakdown.sctScore).toBe(5);
    expect(result.breakdown.htpScore).toBe(5);
  });

  it('includes a generated explanation string mentioning both test scores', () => {
    const result = calculateComprehensiveScore({ grade: 4 }, { totalScore: 7 }, { totalScore: 7 });
    expect(result.explanation).toContain('SCT(문장완성검사): 7점');
    expect(result.explanation).toContain('HTP(그림검사): 7점');
  });
});

describe('generateScoreExplanation', () => {
  it('mentions the danger alert when either risk is "danger"', () => {
    const text = generateScoreExplanation(4, 8, 8, 0, 'danger', 'normal', 1.1, 8);
    expect(text).toContain('중요 알림');
  });

  it('mentions the attention notice when either risk is "attention" but neither is danger', () => {
    const text = generateScoreExplanation(4, 6, 6, 0, 'attention', 'normal', 1.1, 6);
    expect(text).toContain('주의사항');
  });

  it('describes consistency as high/low/moderate based on score difference', () => {
    expect(generateScoreExplanation(4, 7, 7, 0, 'normal', 'normal', 1.1, 7)).toContain('매우 일관됨');
    expect(generateScoreExplanation(4, 9, 2, 7, 'normal', 'normal', 0.9, 5)).toContain('큰 차이');
    expect(generateScoreExplanation(4, 7, 5, 2, 'normal', 'normal', 1.0, 6)).toContain('전반적으로 일치함');
  });
});

describe('calculateComprehensiveScoreFromDomains', () => {
  it('weights emotional/social 30% each for low grades', () => {
    const domains = {
      cognitive: { score: 4 }, emotional: { score: 8 }, social: { score: 8 }, selfConcept: { score: 4 },
    };
    const result = calculateComprehensiveScoreFromDomains(domains, 3);
    expect(result.breakdown.evaluationMethod).toBe('정서적·사회적 중심 평가');
  });

  it('weights cognitive/selfConcept 30% each for high grades', () => {
    const domains = {
      cognitive: { score: 8 }, emotional: { score: 4 }, social: { score: 4 }, selfConcept: { score: 8 },
    };
    const result = calculateComprehensiveScoreFromDomains(domains, 6);
    expect(result.breakdown.evaluationMethod).toBe('인지적·자아개념 중심 평가');
  });

  it('caps the score at 4 when 2+ domains are at or below 3', () => {
    const domains = {
      cognitive: { score: 2 }, emotional: { score: 2 }, social: { score: 9 }, selfConcept: { score: 9 },
    };
    const result = calculateComprehensiveScoreFromDomains(domains, 4);
    expect(result.score).toBeLessThanOrEqual(4);
  });

  it('defaults every domain to 5 when domainScores is missing', () => {
    const result = calculateComprehensiveScoreFromDomains(null, 4);
    expect(result.breakdown.cognitive).toBe(5);
    expect(result.breakdown.emotional).toBe(5);
  });
});

describe('extractDomainScores', () => {
  it('extracts all 4 domain scores from a well-formed report', () => {
    const report = `
===학생프로필===
**[인지적특성]**
점수: 7
논리적으로 사고합니다.
**[정서적특성]**
점수: 6
감정 표현이 풍부합니다.
**[사회적특성]**
점수: 8
친구들과 잘 어울립니다.
**[자아개념]**
점수: 5
자기 이해가 보통입니다.
`;
    const result = extractDomainScores(report);
    expect(result.cognitive.score).toBe(7);
    expect(result.emotional.score).toBe(6);
    expect(result.social.score).toBe(8);
    expect(result.selfConcept.score).toBe(5);
  });

  it('falls back to default scores when the 학생프로필 section is missing', () => {
    const result = extractDomainScores('아무 내용도 없는 텍스트');
    expect(result.cognitive.score).toBe(5);
    expect(result.cognitive.content).toContain('분석하고 있습니다');
  });

  it('ignores an out-of-range score and keeps the default for that domain', () => {
    const report = '===학생프로필===\n**[인지적특성]**\n점수: 15\n내용\n';
    const result = extractDomainScores(report);
    expect(result.cognitive.score).toBe(5);
  });

  it('does not throw on malformed input and returns the default shape', () => {
    expect(() => extractDomainScores(null)).not.toThrow();
    const result = extractDomainScores(null);
    expect(result.cognitive.score).toBe(5);
  });
});
