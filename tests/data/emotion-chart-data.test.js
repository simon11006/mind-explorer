import { describe, it, expect } from 'vitest';
import { prepareEmotionChartData } from '../../src/data/emotion-chart-data.js';

const deps = {
  getCategory: (name) => {
    const map = { '행복해': 'positive', '슬퍼': 'negative', '지루해': 'neutral' };
    return map[name] || 'neutral';
  },
  getIcon: (name) => {
    const map = { '행복해': '😊', '슬퍼': '😢', '지루해': '😑' };
    return map[name] || '😐';
  },
};

describe('prepareEmotionChartData', () => {
  it('returns empty arrays for no emotions', () => {
    const result = prepareEmotionChartData([], deps);
    expect(result).toEqual({ recentEmotions: [], formattedDates: [], emotionScores: [], emotionIcons: [] });
  });

  it('sorts emotions chronologically ascending', () => {
    const emotions = [
      { date: '2026-06-20', emotion: '행복해', intensity: 3 },
      { date: '2026-06-05', emotion: '슬퍼', intensity: 3 },
    ];
    const result = prepareEmotionChartData(emotions, deps);
    expect(result.recentEmotions.map((e) => e.date)).toEqual(['2026-06-05', '2026-06-20']);
  });

  it('formats dates as M/D', () => {
    const emotions = [{ date: '2026-06-05', emotion: '행복해', intensity: 3 }];
    expect(prepareEmotionChartData(emotions, deps).formattedDates).toEqual(['6/5']);
  });

  it('scores positive emotions as +intensity, negative as -intensity, neutral as 0', () => {
    const emotions = [
      { date: '2026-06-01', emotion: '행복해', intensity: 4 },
      { date: '2026-06-02', emotion: '슬퍼', intensity: 5 },
      { date: '2026-06-03', emotion: '지루해', intensity: 2 },
    ];
    expect(prepareEmotionChartData(emotions, deps).emotionScores).toEqual([4, -5, 0]);
  });

  it('defaults intensity to 3 when missing or non-numeric', () => {
    const emotions = [{ date: '2026-06-01', emotion: '행복해', intensity: undefined }];
    expect(prepareEmotionChartData(emotions, deps).emotionScores).toEqual([3]);
  });

  it('maps icons per the injected getIcon function', () => {
    const emotions = [{ date: '2026-06-01', emotion: '슬퍼', intensity: 3 }];
    expect(prepareEmotionChartData(emotions, deps).emotionIcons).toEqual(['😢']);
  });
});
