import { describe, it, expect } from 'vitest';
import { computeQualifiedBadgeTypes } from '../../src/data/badge-qualification.js';

describe('computeQualifiedBadgeTypes', () => {
  it('returns no badges for an empty list', () => {
    expect(computeQualifiedBadgeTypes({ emotions: [], consecutiveDays: 0 })).toEqual([]);
  });

  it('awards first-step for a single emotion', () => {
    const result = computeQualifiedBadgeTypes({ emotions: [{ emotion: '행복해' }], consecutiveDays: 0 });
    expect(result).toContain('first-step');
  });

  it('awards day-milestone badges at exact thresholds', () => {
    const emotions = Array.from({ length: 10 }, () => ({ emotion: '행복해' }));
    const result = computeQualifiedBadgeTypes({ emotions, consecutiveDays: 0 });
    expect(result).toContain('total-10-days');
    expect(result).not.toContain('total-20-days');
  });

  it('awards consecutive-day badges based on the injected streak', () => {
    const emotions = [{ emotion: '행복해' }];
    expect(computeQualifiedBadgeTypes({ emotions, consecutiveDays: 3 })).toContain('consecutive-3-days');
    expect(computeQualifiedBadgeTypes({ emotions, consecutiveDays: 5 })).toEqual(
      expect.arrayContaining(['consecutive-3-days', 'consecutive-5-days']),
    );
    expect(computeQualifiedBadgeTypes({ emotions, consecutiveDays: 2 })).not.toContain('consecutive-3-days');
  });

  it('awards emotion-explorer/diversity based on distinct emotion count', () => {
    const sixDistinct = ['행복해', '편안해', '기대돼', '지루해', '피곤해', '슬퍼'].map((emotion) => ({ emotion }));
    expect(computeQualifiedBadgeTypes({ emotions: sixDistinct, consecutiveDays: 0 })).toContain('emotion-explorer');
    expect(computeQualifiedBadgeTypes({ emotions: sixDistinct, consecutiveDays: 0 })).not.toContain('emotion-diversity');
  });

  it('awards happy-master at 15 occurrences of 행복해', () => {
    const emotions = Array.from({ length: 15 }, () => ({ emotion: '행복해' }));
    expect(computeQualifiedBadgeTypes({ emotions, consecutiveDays: 0 })).toContain('happy-master');
  });

  it('awards curiosity-finder at 8+ occurrences of the real emotion name 궁금해', () => {
    const emotions = Array.from({ length: 8 }, () => ({ emotion: '궁금해' }));
    expect(computeQualifiedBadgeTypes({ emotions, consecutiveDays: 0 })).toContain('curiosity-finder');
  });

  it('does not award curiosity-finder below the 8-occurrence threshold', () => {
    const emotions = Array.from({ length: 7 }, () => ({ emotion: '궁금해' }));
    expect(computeQualifiedBadgeTypes({ emotions, consecutiveDays: 0 })).not.toContain('curiosity-finder');
  });

  it('deduplicates the returned badge list', () => {
    const emotions = Array.from({ length: 100 }, () => ({ emotion: '행복해' }));
    const result = computeQualifiedBadgeTypes({ emotions, consecutiveDays: 10 });
    expect(result.length).toBe(new Set(result).size);
  });
});
