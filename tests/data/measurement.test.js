import { describe, it, expect } from 'vitest';
import {
  emotionGranularity,
  intensitySummary,
  intensityTrend,
  emotionDistribution,
  supportSignals,
  SUPPORT_SIGNAL_DEFAULTS,
} from '../../src/data/measurement.js';

// 실제 카탈로그 감정 사용(단일출처). 부정 고강도/긍정/중립 섞어 검증.
const R = (emotion, intensity, date) => ({ emotion, intensity, date });

describe('emotionGranularity', () => {
  it('고유 감정/가족 수와 지수', () => {
    const recs = [R('행복해', 3, '2026-03-01'), R('슬퍼', 4, '2026-03-02'), R('행복해', 2, '2026-03-03')];
    const g = emotionGranularity(recs);
    expect(g.distinctEmotions).toBe(2); // 행복해, 슬퍼
    expect(g.distinctFamilies).toBe(2); // joy, sad
    expect(g.granularityIndex).toBeCloseTo(2 / 3, 5);
  });

  it('빈/널 입력은 0', () => {
    expect(emotionGranularity([])).toEqual({ distinctEmotions: 0, distinctFamilies: 0, granularityIndex: 0 });
    expect(emotionGranularity(null).distinctEmotions).toBe(0);
  });

  it('vocabSize 분모(과대평가 방지)', () => {
    const recs = [R('행복해', 3), R('슬퍼', 3), R('화가 나', 3), R('걱정돼', 3)];
    // distinct=4, denom=min(4, vocabSize=10)=4 → 1
    expect(emotionGranularity(recs, { vocabSize: 10 }).granularityIndex).toBeCloseTo(1, 5);
  });
});

describe('intensitySummary', () => {
  it('전체/부정 평균 + 고강도 부정 카운트', () => {
    const recs = [R('행복해', 2), R('슬퍼', 5), R('화가 나', 4), R('궁금해', 3)];
    const s = intensitySummary(recs);
    expect(s.meanIntensity).toBeCloseTo((2 + 5 + 4 + 3) / 4, 5);
    expect(s.negMeanIntensity).toBeCloseTo((5 + 4) / 2, 5);
    expect(s.highIntensityNegativeCount).toBe(2); // 슬퍼5, 화가나4 (≥4)
  });

  it('부정 없으면 negMean null, 빈입력 null', () => {
    expect(intensitySummary([R('행복해', 3)]).negMeanIntensity).toBeNull();
    expect(intensitySummary([]).meanIntensity).toBeNull();
  });
});

describe('intensityTrend', () => {
  it('데이터 부족(<minRecords)이면 null', () => {
    expect(intensityTrend([R('슬퍼', 5, '2026-03-01')]).direction).toBeNull();
  });

  it('후반 고강도 부정 비율이 늘면 worsened', () => {
    const recs = [
      R('행복해', 3, '2026-03-01'), R('행복해', 3, '2026-03-02'), R('궁금해', 3, '2026-03-03'),
      R('슬퍼', 5, '2026-03-04'), R('화가 나', 5, '2026-03-05'), R('걱정돼', 4, '2026-03-06'),
    ];
    expect(intensityTrend(recs).direction).toBe('worsened');
  });

  it('후반 고강도 부정 비율이 줄면 eased', () => {
    const recs = [
      R('슬퍼', 5, '2026-03-01'), R('화가 나', 5, '2026-03-02'), R('걱정돼', 4, '2026-03-03'),
      R('행복해', 3, '2026-03-04'), R('행복해', 3, '2026-03-05'), R('궁금해', 3, '2026-03-06'),
    ];
    expect(intensityTrend(recs).direction).toBe('eased');
  });
});

describe('emotionDistribution', () => {
  it('카운트/비율/가족별', () => {
    const recs = [R('행복해', 3), R('슬퍼', 3), R('화가 나', 3), R('궁금해', 3)];
    const d = emotionDistribution(recs);
    expect(d.counts).toEqual({ positive: 1, negative: 2, neutral: 1 });
    expect(d.total).toBe(4);
    expect(d.ratios.negative).toBeCloseTo(0.5, 5);
    expect(d.byFamily.joy).toBe(1);
    expect(d.byFamily.sad).toBe(1);
    expect(d.byFamily.anger).toBe(1);
    expect(d.byFamily.neutral).toBe(1);
  });

  it('빈입력', () => {
    const d = emotionDistribution([]);
    expect(d.total).toBe(0);
    expect(d.ratios.positive).toBe(0);
  });
});

describe('supportSignals', () => {
  it('고강도 부정 ≥ 임계면 신호 active', () => {
    const recs = Array.from({ length: 5 }, (_, i) => R('슬퍼', 5, `2026-03-${10 + i}`));
    const sig = supportSignals(recs).find((s) => s.id === 'frequentHighIntensityNegative');
    expect(sig.active).toBe(true);
    expect(sig.value).toBe(5);
  });

  it('임계값 오버라이드(교육자 조정)', () => {
    const recs = Array.from({ length: 5 }, (_, i) => R('슬퍼', 5, `2026-03-${10 + i}`));
    const sig = supportSignals(recs, { thresholds: { frequentHighNegCount: 10 } }).find(
      (s) => s.id === 'frequentHighIntensityNegative'
    );
    expect(sig.active).toBe(false);
  });

  it('연속 고강도 부정 일수 신호', () => {
    const recs = [R('슬퍼', 5, '2026-03-01'), R('화가 나', 4, '2026-03-02'), R('걱정돼', 5, '2026-03-03')];
    const sig = supportSignals(recs).find((s) => s.id === 'consecutiveDistress');
    expect(sig.value).toBe(3);
    expect(sig.active).toBe(true);
  });

  it('참여율은 주입될 때만 신호 포함', () => {
    expect(supportSignals([]).some((s) => s.id === 'lowParticipation')).toBe(false);
    const sig = supportSignals([], { participationRate: 0.3 }).find((s) => s.id === 'lowParticipation');
    expect(sig.active).toBe(true);
  });

  it('기본 임계값 상수 노출', () => {
    expect(SUPPORT_SIGNAL_DEFAULTS.frequentHighNegCount).toBe(5);
  });
});
