import { describe, it, expect } from 'vitest';
import { buildRiskDistConfig, buildEmotionRatioConfig, buildNegCauseConfig } from '../../src/ui/growth-trend/school-wide-charts.js';
import { buildGradeEmotionConfig } from '../../src/ui/growth-trend/by-grade-charts.js';
import { buildPrePostConfig, buildRCIChartConfig } from '../../src/ui/growth-trend/research-stats-charts.js';
import { formatMonth } from '../../src/data/growth-trend-stats.js';

function classify(emotion) {
  const positive = ['행복해', '편안해'];
  const negative = ['슬퍼', '화가 나'];
  if (positive.includes(emotion)) return 'positive';
  if (negative.includes(emotion)) return 'negative';
  return 'neutral';
}

function getMonthFromDate(dateStr) {
  return String(dateStr).slice(0, 7);
}

describe('buildRiskDistConfig', () => {
  it('produces a line chart with 5 risk-level datasets', () => {
    const months = ['2026-03', '2026-04'];
    const config = buildRiskDistConfig(months, [], classify, getMonthFromDate, formatMonth, 'percent');
    expect(config.type).toBe('line');
    expect(config.data.datasets).toHaveLength(5);
    expect(config.data.labels).toEqual(['2026년 3월', '2026년 4월']);
  });

  it('switches y-axis title between percent and count mode', () => {
    const months = ['2026-03'];
    const pct = buildRiskDistConfig(months, [], classify, getMonthFromDate, formatMonth, 'percent');
    const cnt = buildRiskDistConfig(months, [], classify, getMonthFromDate, formatMonth, 'count');
    expect(pct.options.scales.y.title.text).toBe('%');
    expect(cnt.options.scales.y.title.text).toBe('학생 수');
  });
});

describe('buildEmotionRatioConfig', () => {
  it('computes positive/negative rate datasets per month', () => {
    const emotionData = [
      { date: '2026-03-01', emotion: '행복해' },
      { date: '2026-03-02', emotion: '슬퍼' },
    ];
    const config = buildEmotionRatioConfig(['2026-03'], emotionData, classify, getMonthFromDate, formatMonth);
    expect(config.data.datasets[0].data).toEqual([50]); // positive rate
    expect(config.data.datasets[1].data).toEqual([50]); // negative rate
  });
});

describe('buildNegCauseConfig', () => {
  it('keeps only the top 8 causes among negative emotions', () => {
    const emotionData = Array.from({ length: 10 }, (_, i) => ({ emotion: '슬퍼', reason: `원인${i}` }));
    const config = buildNegCauseConfig(emotionData, classify);
    expect(config.data.labels.length).toBeLessThanOrEqual(8);
  });
});

describe('buildGradeEmotionConfig', () => {
  it('filters to the given grade emotions before computing rates', () => {
    const gradeEmotions = [{ date: '2026-03-01', emotion: '행복해' }];
    const config = buildGradeEmotionConfig(['2026-03'], gradeEmotions, getMonthFromDate, classify, formatMonth);
    expect(config.data.datasets[0].data).toEqual([100]);
    expect(config.data.datasets[1].data).toEqual([0]);
  });
});

describe('buildPrePostConfig', () => {
  it('excludes insufficient-data rows from the bar chart', () => {
    const prepost = [
      { label: 'A', preMean: 1, postMean: 2, insufficient: false },
      { label: 'B', insufficient: true, n: 1 },
    ];
    const config = buildPrePostConfig(prepost);
    expect(config.data.labels).toEqual(['A']);
  });
});

describe('buildRCIChartConfig', () => {
  it('splits students into improved/stable/worsened scatter datasets', () => {
    const rciResults = {
      details: [
        { category: 'improved', pre: { posRate: 10 }, post: { posRate: 80 } },
        { category: 'stable', pre: { posRate: 50 }, post: { posRate: 52 } },
        { category: 'worsened', pre: { posRate: 80 }, post: { posRate: 10 } },
      ],
    };
    const config = buildRCIChartConfig(rciResults);
    expect(config.data.datasets[0].data).toEqual([{ x: 10, y: 80 }]);
    expect(config.data.datasets[1].data).toEqual([{ x: 50, y: 52 }]);
    expect(config.data.datasets[2].data).toEqual([{ x: 80, y: 10 }]);
  });
});
