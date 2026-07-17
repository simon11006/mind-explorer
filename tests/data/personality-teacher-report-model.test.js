import { describe, expect, it } from 'vitest';
import { buildPersonalityTeacherReportModel, scoreBand, toReportScore } from '../../src/data/personality-teacher-report-model.js';

describe('personality teacher report model', () => {
  it('converts five-point domain scores to report scores without calling them percentiles', () => {
    expect(toReportScore('extraversion', 1)).toBe(0);
    expect(toReportScore('extraversion', 5)).toBe(100);
    expect(toReportScore('neuroticism', 1)).toBe(100);
    expect(toReportScore('neuroticism', 5)).toBe(0);
  });

  it('uses neutral five-band labels', () => {
    expect(scoreBand(80).label).toBe('매우 높음');
    expect(scoreBand(50).label).toBe('보통');
    expect(scoreBand(20).label).toBe('매우 낮음');
  });

  it('builds five domains and fifteen BFI-2 facets from a 60-answer report', () => {
    const model = buildPersonalityTeacherReportModel({
      scores: { extraversion: 4, agreeableness: 3, conscientiousness: 3, neuroticism: 2, openness: 4 },
      answers: Array.from({ length: 60 }, (_, index) => (index % 5) + 1),
    });
    expect(model.domains).toHaveLength(5);
    expect(model.domains.flatMap((domain) => domain.facets)).toHaveLength(15);
    expect(model.reliability).toBeTruthy();
    expect(model.profileHighlights.length).toBeGreaterThanOrEqual(2);
    expect(model.domains.every((domain) => domain.reading && domain.observation && domain.support)).toBe(true);
    expect(model.domains.some((domain) => domain.facetPattern.includes('하위요인') || domain.facetPattern.includes('고른 모습'))).toBe(true);
  });
});
