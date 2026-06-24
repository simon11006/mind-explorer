import { describe, it, expect } from 'vitest';
import { computeEmotionStatsSummary } from '../../src/data/emotion-stats-summary.js';

const getCategory = (name) => {
  const map = { '행복해': 'positive', '편안해': 'positive', '슬퍼': 'negative', '지루해': 'neutral' };
  return map[name] || 'neutral';
};

describe('computeEmotionStatsSummary', () => {
  it('returns zeroed-out result for an empty list', () => {
    const result = computeEmotionStatsSummary([], getCategory);
    expect(result).toEqual({
      totalEmotions: 0,
      emotionCounts: {},
      categoryCounts: { positive: 0, negative: 0, neutral: 0 },
      mostFrequentEmotion: '',
      maxCount: 0,
      sortedEmotions: [],
    });
  });

  it('counts emotions and categories', () => {
    const emotions = [
      { emotion: '행복해' }, { emotion: '행복해' }, { emotion: '슬퍼' }, { emotion: '지루해' },
    ];
    const result = computeEmotionStatsSummary(emotions, getCategory);
    expect(result.totalEmotions).toBe(4);
    expect(result.emotionCounts).toEqual({ '행복해': 2, '슬퍼': 1, '지루해': 1 });
    expect(result.categoryCounts).toEqual({ positive: 2, negative: 1, neutral: 1 });
  });

  it('picks the most frequent emotion (first to reach the max count wins ties)', () => {
    const emotions = [{ emotion: '행복해' }, { emotion: '행복해' }, { emotion: '슬퍼' }];
    const result = computeEmotionStatsSummary(emotions, getCategory);
    expect(result.mostFrequentEmotion).toBe('행복해');
    expect(result.maxCount).toBe(2);
  });

  it('sorts emotions by count descending and excludes zero counts', () => {
    const emotions = [
      { emotion: '슬퍼' }, { emotion: '행복해' }, { emotion: '행복해' }, { emotion: '행복해' },
    ];
    const result = computeEmotionStatsSummary(emotions, getCategory);
    expect(result.sortedEmotions).toEqual([['행복해', 3], ['슬퍼', 1]]);
  });
});
