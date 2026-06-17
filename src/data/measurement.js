/*
 * 감정 측정 모델 (과제 B) — 비병리화 코어 (순수 함수).
 *
 * 설계: docs/superpowers/specs/2026-06-17-measurement-model-redesign-design.md
 * 원칙: 감정에 좋고 나쁨 없음. "부정 비율"이 아니라 ①감정 어휘 다양성(granularity·성장)
 *       ②고통의 강도·추이 ③참여 ④서술 분포 ⑤교사 해석용 '지원 신호'(진단 아님)로 본다.
 *
 * 입력: records = [{ emotion, intensity(1~5), date('YYYY-MM-DD') }]
 * 분류/가족은 카탈로그 단일출처(emotionCategoryOf/family)를 기본 사용하되,
 * 테스트·교육자 조정을 위해 opts로 주입 가능(categoryOf/familyOf/thresholds).
 */
import { EMOTION_CATALOG, emotionCategoryOf } from './emotion-catalog.js';

const _familyByName = new Map(EMOTION_CATALOG.map((e) => [e.name, e.family]));
function defaultFamilyOf(name) {
  return _familyByName.get(name) || 'neutral';
}
function defaultCategoryOf(name) {
  return emotionCategoryOf(name);
}

function cleanRecords(recs) {
  return Array.isArray(recs) ? recs.filter((r) => r && r.emotion) : [];
}
function intensityOf(r) {
  const n = parseInt(r && r.intensity, 10);
  return Number.isFinite(n) ? n : 3;
}
function mean(nums) {
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
}

// ── 1. 감정 다양성(granularity) — 성장 지표(긍/부 무관). 더 많은 감정을 구별해 표현할수록 높다. ──
export function emotionGranularity(recs, opts = {}) {
  const familyOf = opts.familyOf || defaultFamilyOf;
  const list = cleanRecords(recs);
  const distinctEmotions = new Set(list.map((r) => r.emotion)).size;
  const distinctFamilies = new Set(list.map((r) => familyOf(r.emotion))).size;
  if (list.length === 0) {
    return { distinctEmotions: 0, distinctFamilies: 0, granularityIndex: 0 };
  }
  // 기록이 적을 때 과대평가 방지: 분모는 기록수와 어휘크기 중 작은 값.
  const denom = Math.max(1, Math.min(list.length, opts.vocabSize || list.length));
  return {
    distinctEmotions,
    distinctFamilies,
    granularityIndex: distinctEmotions / denom,
  };
}

// ── 2. 강도 요약 + 추이 — 고통은 분포가 아니라 강도·지속·변화로 본다. ──
export function intensitySummary(recs, opts = {}) {
  const categoryOf = opts.categoryOf || defaultCategoryOf;
  const high = opts.highThreshold || 4;
  const list = cleanRecords(recs);
  if (list.length === 0) {
    return { meanIntensity: null, negMeanIntensity: null, highIntensityNegativeCount: 0 };
  }
  const negs = list.filter((r) => categoryOf(r.emotion) === 'negative');
  return {
    meanIntensity: mean(list.map(intensityOf)),
    negMeanIntensity: negs.length ? mean(negs.map(intensityOf)) : null,
    highIntensityNegativeCount: negs.filter((r) => intensityOf(r) >= high).length,
  };
}

// 기간을 날짜순 전/후반으로 나눠 고강도 부정 '비율'의 변화로 완화/유지/심화 판정. 데이터 부족 시 null.
export function intensityTrend(recs, opts = {}) {
  const categoryOf = opts.categoryOf || defaultCategoryOf;
  const high = opts.highThreshold || 4;
  const minN = opts.minRecords || 6;
  const t = typeof opts.trendThreshold === 'number' ? opts.trendThreshold : 0.1;
  const list = cleanRecords(recs)
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (list.length < minN) return { direction: null, earlyRate: null, lateRate: null };
  const half = Math.floor(list.length / 2);
  const earlyList = list.slice(0, half);
  const lateList = list.slice(half);
  const rate = (sub) =>
    sub.filter((r) => categoryOf(r.emotion) === 'negative' && intensityOf(r) >= high).length /
    sub.length;
  const earlyRate = rate(earlyList);
  const lateRate = rate(lateList);
  let direction = 'same';
  if (lateRate > earlyRate + t) direction = 'worsened';
  else if (lateRate < earlyRate - t) direction = 'eased';
  return { direction, earlyRate, lateRate };
}

// ── 3. 서술 분포 — 가치판단 없는 카운트/비율. 단일 '긍정률 점수'로 환원하지 않음(비대칭 편향 회피). ──
export function emotionDistribution(recs, opts = {}) {
  const categoryOf = opts.categoryOf || defaultCategoryOf;
  const familyOf = opts.familyOf || defaultFamilyOf;
  const list = cleanRecords(recs);
  const counts = { positive: 0, negative: 0, neutral: 0 };
  const byFamily = {};
  for (const r of list) {
    const c = categoryOf(r.emotion);
    counts[c] = (counts[c] || 0) + 1;
    const f = familyOf(r.emotion);
    byFamily[f] = (byFamily[f] || 0) + 1;
  }
  const total = list.length;
  const ratios = total
    ? { positive: counts.positive / total, negative: counts.negative / total, neutral: counts.neutral / total }
    : { positive: 0, negative: 0, neutral: 0 };
  return { counts, ratios, byFamily, total };
}

function isNextDay(a, b) {
  const ms = new Date(b).getTime() - new Date(a).getTime();
  return Math.round(ms / 86400000) === 1;
}
// 고강도 부정이 있던 '날'의 최장 연속 일수.
function consecutiveDistressDays(list, high, categoryOf) {
  const distressDays = [
    ...new Set(
      list
        .filter((r) => categoryOf(r.emotion) === 'negative' && intensityOf(r) >= high)
        .map((r) => r.date)
    ),
  ].sort();
  let max = 0;
  let cur = 0;
  let prev = null;
  for (const d of distressDays) {
    cur = prev && isNextDay(prev, d) ? cur + 1 : 1;
    if (cur > max) max = cur;
    prev = d;
  }
  return max;
}

// ── 4. 지원 신호 — 점수/진단이 아니라 교사가 해석할 서술적 신호 배열. 임계값은 교육자 조정 가능. ──
export const SUPPORT_SIGNAL_DEFAULTS = {
  highIntensityThreshold: 4, // 강도 ≥4를 '강한' 감정으로
  frequentHighNegCount: 5, // 최근 기간 고강도 부정 ≥5건
  lowParticipationRate: 0.5, // 참여율 <50%
  consecutiveDistressDays: 3, // 연속 고강도 부정 ≥3일
};

export function supportSignals(recs, opts = {}) {
  const cfg = { ...SUPPORT_SIGNAL_DEFAULTS, ...(opts.thresholds || {}) };
  const categoryOf = opts.categoryOf || defaultCategoryOf;
  const list = cleanRecords(recs);
  const summary = intensitySummary(list, { categoryOf, highThreshold: cfg.highIntensityThreshold });
  const trend = intensityTrend(list, { categoryOf, highThreshold: cfg.highIntensityThreshold });
  const consec = consecutiveDistressDays(list, cfg.highIntensityThreshold, categoryOf);

  const signals = [
    {
      id: 'frequentHighIntensityNegative',
      active: summary.highIntensityNegativeCount >= cfg.frequentHighNegCount,
      value: summary.highIntensityNegativeCount,
      threshold: cfg.frequentHighNegCount,
      message: '강한 속상함·화·걱정이 자주 보여요. 가볍게 이야기를 나눠보면 좋아요.',
    },
    {
      id: 'risingDistress',
      active: trend.direction === 'worsened',
      value: trend.direction,
      message: '최근 들어 힘든 감정의 강도가 커지는 흐름이에요.',
    },
    {
      id: 'consecutiveDistress',
      active: consec >= cfg.consecutiveDistressDays,
      value: consec,
      threshold: cfg.consecutiveDistressDays,
      message: '여러 날 이어서 강한 힘든 감정이 보여요.',
    },
  ];

  // 참여율은 달력 맥락이 필요해 호출처가 주입(있을 때만 신호 포함).
  if (typeof opts.participationRate === 'number') {
    signals.push({
      id: 'lowParticipation',
      active: opts.participationRate < cfg.lowParticipationRate,
      value: opts.participationRate,
      threshold: cfg.lowParticipationRate,
      message: '감정 기록이 뜸해요. 참여를 북돋워 주세요.',
    });
  }
  return signals;
}
