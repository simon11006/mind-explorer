import { describe, it, expect } from 'vitest';
import { getDefaultInsights } from '../../src/data/default-emotion-insights.js';

const getCategory = (name) => {
  const map = { '행복해': 'positive', '편안해': 'positive', '슬퍼': 'negative', '화가 나': 'negative', '지루해': 'neutral' };
  return map[name] || 'neutral';
};

describe('getDefaultInsights', () => {
  it('returns the positive-leaning message when positives outnumber negatives', () => {
    const emotions = [{ emotion: '행복해' }, { emotion: '행복해' }, { emotion: '슬퍼' }];
    const html = getDefaultInsights(emotions, getCategory);
    expect(html).toContain('긍정적인 감정을 많이 느끼고 있네요');
  });

  it('returns the negative-leaning message when negatives outnumber positives', () => {
    const emotions = [{ emotion: '슬퍼' }, { emotion: '화가 나' }, { emotion: '행복해' }];
    const html = getDefaultInsights(emotions, getCategory);
    expect(html).toContain('조금 어려운 감정들을 경험하고 있군요');
  });

  it('returns the balanced message when positive and negative counts tie', () => {
    const emotions = [{ emotion: '행복해' }, { emotion: '슬퍼' }, { emotion: '지루해' }];
    const html = getDefaultInsights(emotions, getCategory);
    expect(html).toContain('골고루 경험하고 있네요');
  });

  it('returns the balanced message for an empty list (0 vs 0 ties)', () => {
    const html = getDefaultInsights([], getCategory);
    expect(html).toContain('골고루 경험하고 있네요');
  });

  it('only considers the most recent 7 emotions', () => {
    // 처음 10개는 전부 부정, 마지막 7개에 긍정을 많이 넣어서 최근 7개만 보면 긍정이 많아짐
    const negatives = Array.from({ length: 10 }, () => ({ emotion: '슬퍼' }));
    const recentPositives = [
      { emotion: '행복해' }, { emotion: '행복해' }, { emotion: '행복해' }, { emotion: '행복해' },
      { emotion: '행복해' }, { emotion: '슬퍼' }, { emotion: '슬퍼' },
    ];
    const html = getDefaultInsights([...negatives, ...recentPositives], getCategory);
    expect(html).toContain('긍정적인 감정을 많이 느끼고 있네요');
  });
});
