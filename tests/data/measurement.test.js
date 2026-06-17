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

// Task 8: 더미 학급 비병리화 확인 — 고학년 부정多 학급 불이익 해소 검증
describe('비병리화 검증 — 더미 학급 비교 (Task 8)', () => {
  // 고학년 학급: 부정 감정 종류는 많지만 강도 보통(1~3), 감정 어휘 풍부
  // → 구 모델(긍정률 기준): 낮은 점수 → 불이익
  // → 새 모델: 다양성 높음, 고강도 부정 없음 → 지원 신호 inactive
  const 부정다양학급 = [
    R('슬퍼', 2, '2026-03-01'), R('화가 나', 2, '2026-03-02'),
    R('걱정돼', 2, '2026-03-03'), R('외로워', 2, '2026-03-04'),
    R('짜증나', 3, '2026-03-05'), R('속상해', 2, '2026-03-06'),
    R('긴장돼', 2, '2026-03-07'), R('행복해', 3, '2026-03-08'),
    R('즐거워', 3, '2026-03-09'), R('편안해', 3, '2026-03-10'),
  ];

  // 단조 긍정 학급: 같은 긍정 반복 + 고강도 부정(강도5) 5건 — 임계값 충족
  // → 구 모델(긍정률 기준): 긍정률 50% → 부정다양 40%보다 높아 "덜 위험"으로 오탐
  // → 새 모델: 다양성 낮음(2종), 고강도 부정 신호 active → 실질 고통 포착
  const 단조긍정학급 = [
    R('행복해', 4, '2026-03-01'), R('행복해', 4, '2026-03-02'),
    R('행복해', 4, '2026-03-03'), R('행복해', 4, '2026-03-04'),
    R('행복해', 4, '2026-03-05'), R('슬퍼', 5, '2026-03-06'),
    R('슬퍼', 5, '2026-03-07'), R('슬퍼', 5, '2026-03-08'),
    R('슬퍼', 5, '2026-03-09'), R('슬퍼', 5, '2026-03-10'),
  ];

  it('부정 다양 학급이 단조 긍정 학급보다 감정 다양성이 높다', () => {
    const g1 = emotionGranularity(부정다양학급);
    const g2 = emotionGranularity(단조긍정학급);
    expect(g1.distinctEmotions).toBeGreaterThan(g2.distinctEmotions);
    expect(g1.granularityIndex).toBeGreaterThan(g2.granularityIndex);
  });

  it('부정 다양 학급: 강도 낮아 고강도 부정 지원 신호 inactive', () => {
    const sigs = supportSignals(부정다양학급);
    const sig = sigs.find((s) => s.id === 'frequentHighIntensityNegative');
    expect(sig.active).toBe(false);
    expect(sig.value).toBe(0); // 강도 ≥4 부정 없음
  });

  it('단조 긍정 학급: 고강도 부정 5건 반복 → 지원 신호 active', () => {
    const sigs = supportSignals(단조긍정학급);
    const sig = sigs.find((s) => s.id === 'frequentHighIntensityNegative');
    expect(sig.active).toBe(true); // 슬퍼 강도5 × 5건 = 임계값(5) 충족
    expect(sig.value).toBe(5);
  });

  it('구 긍정률 기준으로는 부정다양 학급이 구조적으로 불리(비교 서술)', () => {
    const d1 = emotionDistribution(부정다양학급);
    const d2 = emotionDistribution(단조긍정학급);
    // 부정다양: 긍정4/부정6 → 긍정률 40%. 단조긍정: 긍정5/부정5 → 긍정률 50%
    // 구 모델은 긍정률로 점수화하므로 부정다양 학급이 더 불리 → 비병리화 필요 근거
    expect(d1.ratios.positive).toBeLessThan(d2.ratios.positive);
  });

  it('새 모델에서 부정다양 학급은 더 많은 감정 가족을 표현(풍부한 정서 문해력)', () => {
    const g1 = emotionGranularity(부정다양학급);
    const g2 = emotionGranularity(단조긍정학급);
    expect(g1.distinctFamilies).toBeGreaterThanOrEqual(g2.distinctFamilies);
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
