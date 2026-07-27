import { EMOTION_CATALOG } from './emotion-catalog.js';
import { emotionQuadrant } from './emotion-analysis-v2.js';

// teacher/t-growth-trend.js(성장추이 분석 탭)의 순수 통계 계산 함수들. 그대로 옮긴 것이다.
// window.GrowthTrendModule.state 전역 읽기는 매개변수로 주입받는다.

export function getMonthList(startMonth, endMonth) {
  const months = [];
  const [sy, sm] = startMonth.split('-').map(Number);
  const [ey, em] = endMonth.split('-').map(Number);
  let y = sy;
  let m = sm;
  while (y < ey || (y === ey && m <= em)) {
    months.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) { m = 1; y++; }
  }
  return months;
}

export function getResearchPeriods(months, { researchPreStart, researchPreEnd, researchPostStart, researchPostEnd } = {}) {
  if (months.length === 0) return { preMonths: [], postMonths: [] };
  const first = months[0];
  const last = months[months.length - 1];
  const preStart = researchPreStart || first;
  const preEnd = researchPreEnd || first;
  const postStart = researchPostStart || last;
  const postEnd = researchPostEnd || last;
  const preMonths = months.filter((m) => m >= preStart && m <= preEnd);
  const postMonths = months.filter((m) => m >= postStart && m <= postEnd);
  return { preMonths, postMonths };
}

export function formatMonth(monthStr) {
  const [y, m] = monthStr.split('-');
  return `${y}년 ${parseInt(m)}월`;
}

export function getStudentKey(record) {
  if (record.studentId) return record.studentId;
  if (record.student) {
    return `${record.student.grade}-${record.student.class}-${record.student.number}`;
  }
  const g = record.grade || '';
  const c = record.class || '';
  const n = record.number || record.studentNumber || '';
  return `${g}-${c}-${n}`;
}

export function getStudentName(record) {
  if (record.studentName) return record.studentName;
  if (record.student && record.student.name) return record.student.name;
  if (record.name) return record.name;
  return '이름 없음';
}

export function getStudentGrade(record) {
  if (record.grade) return parseInt(record.grade);
  if (record.student && record.student.grade) return parseInt(record.student.grade);
  return 0;
}

export function getStudentClass(record) {
  if (record.class) return parseInt(record.class);
  if (record.student && record.student.class) return parseInt(record.student.class);
  return 0;
}

// classifyEmotion/getMonthFromDate: t-growth-trend.js의 gtClassifyEmotion/gtGetMonthFromDate를
// 매개변수로 주입받는다(각각 emotionCategoryOf/firestoreToYM에 위임하는 기존 함수 그대로).
export function calcMonthlyRiskDistribution(months, emotionData, classifyEmotion, getMonthFromDate) {
  const result = { excellent: [], good: [], normal: [], attention: [], danger: [] };

  months.forEach((month) => {
    const monthEmotions = emotionData.filter((e) => getMonthFromDate(e.date) === month);
    const studentMap = {};
    monthEmotions.forEach((e) => {
      const key = getStudentKey(e);
      if (!studentMap[key]) studentMap[key] = { positive: 0, negative: 0, total: 0 };
      studentMap[key].total++;
      if (classifyEmotion(e.emotion) === 'positive') studentMap[key].positive++;
      if (classifyEmotion(e.emotion) === 'negative') studentMap[key].negative++;
    });

    const counts = { excellent: 0, good: 0, normal: 0, attention: 0, danger: 0 };
    Object.values(studentMap).forEach((s) => {
      if (s.total === 0) return;
      const posRate = s.positive / s.total;
      const negRate = s.negative / s.total;
      if (posRate >= 0.7) counts.excellent++;
      else if (posRate >= 0.5) counts.good++;
      else if (posRate >= 0.3) counts.normal++;
      else if (negRate >= 0.5) counts.danger++;
      else counts.attention++;
    });

    result.excellent.push(counts.excellent);
    result.good.push(counts.good);
    result.normal.push(counts.normal);
    result.attention.push(counts.attention);
    result.danger.push(counts.danger);
  });

  return result;
}

export function calcStudentLevelStats(
  { emotionData, worryData, relationshipData },
  { preMonths, postMonths },
  classifyEmotion,
  getMonthFromDate,
) {
  const studentMap = {};
  emotionData.forEach((e) => {
    const key = getStudentKey(e);
    if (!studentMap[key]) {
      studentMap[key] = {
        key, name: getStudentName(e),
        grade: getStudentGrade(e), classNum: getStudentClass(e),
        pre: [], post: [],
      };
    }
    const month = getMonthFromDate(e.date);
    if (preMonths.includes(month)) studentMap[key].pre.push(e);
    else if (postMonths.includes(month)) studentMap[key].post.push(e);
  });

  const worryMap = {};
  worryData.forEach((w) => {
    const key = getStudentKey(w);
    if (!worryMap[key]) worryMap[key] = { pre: 0, post: 0 };
    let d = w.createdAt;
    if (d && d.toDate) d = d.toDate();
    if (d instanceof Date) {
      const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (preMonths.includes(m)) worryMap[key].pre++;
      else if (postMonths.includes(m)) worryMap[key].post++;
    }
  });

  const relMap = {};
  relationshipData.forEach((r) => {
    const key = getStudentKey(r);
    if (!relMap[key]) relMap[key] = { pre: 0, post: 0 };
    const m = r.month || '';
    if (preMonths.includes(m)) relMap[key].pre++;
    else if (postMonths.includes(m)) relMap[key].post++;
  });

  const results = [];
  Object.values(studentMap).forEach((s) => {
    const calcMetrics = (records) => {
      if (records.length === 0) return {
        posRate: null, negRate: null,
        comfortableHighRate: null, comfortableLowRate: null,
        uncomfortableHighRate: null, uncomfortableLowRate: null,
        comfortableRate: null, uncomfortableRate: null,
        highIntensityDiscomfortRate: null,
        uncomfortableHighCount: 0, uncomfortableLowCount: 0,
        intensity: null, diversity: null, diversityRate: null, count: 0,
      };
      const pos = records.filter((e) => classifyEmotion(e.emotion) === 'positive').length;
      const neg = records.filter((e) => classifyEmotion(e.emotion) === 'negative').length;
      const quadrants = records.map((record) => {
        const catalogQuadrant = emotionQuadrant(record.emotion);
        if (catalogQuadrant) return catalogQuadrant;
        const legacyCategory = classifyEmotion(record.emotion);
        if (legacyCategory === 'positive') return 'comfortableHigh';
        if (legacyCategory === 'negative') return 'uncomfortableHigh';
        return null;
      }).filter(Boolean);
      const quadrantCounts = {
        comfortableHigh: quadrants.filter((value) => value === 'comfortableHigh').length,
        comfortableLow: quadrants.filter((value) => value === 'comfortableLow').length,
        uncomfortableHigh: quadrants.filter((value) => value === 'uncomfortableHigh').length,
        uncomfortableLow: quadrants.filter((value) => value === 'uncomfortableLow').length,
      };
      const quadrantTotal = quadrants.length;
      const rate = (key) => quadrantTotal ? (quadrantCounts[key] / quadrantTotal) * 100 : null;
      const highIntensityDiscomfort = records.filter((record) => {
        const quadrant = emotionQuadrant(record.emotion)
          || (classifyEmotion(record.emotion) === 'negative' ? 'uncomfortableHigh' : null);
        return quadrant?.startsWith('uncomfortable') && Number(record.intensity || 3) >= 4;
      }).length;
      const intensities = records.map((e) => Number(e.intensity) || 3).filter((v) => v > 0);
      const types = new Set(records.map((e) => e.emotion)).size;
      return {
        posRate: (pos / records.length) * 100,
        negRate: (neg / records.length) * 100,
        comfortableHighRate: rate('comfortableHigh'),
        comfortableLowRate: rate('comfortableLow'),
        uncomfortableHighRate: rate('uncomfortableHigh'),
        uncomfortableLowRate: rate('uncomfortableLow'),
        comfortableRate: quadrantTotal
          ? ((quadrantCounts.comfortableHigh + quadrantCounts.comfortableLow) / quadrantTotal) * 100
          : null,
        uncomfortableRate: quadrantTotal
          ? ((quadrantCounts.uncomfortableHigh + quadrantCounts.uncomfortableLow) / quadrantTotal) * 100
          : null,
        highIntensityDiscomfortRate: quadrantTotal ? (highIntensityDiscomfort / quadrantTotal) * 100 : null,
        uncomfortableHighCount: quadrantCounts.uncomfortableHigh,
        uncomfortableLowCount: quadrantCounts.uncomfortableLow,
        intensity: intensities.length > 0 ? intensities.reduce((a, b) => a + b, 0) / intensities.length : null,
        diversity: types,
        diversityRate: (types / records.length) * 100,
        count: records.length,
      };
    };

    const pre = calcMetrics(s.pre);
    const post = calcMetrics(s.post);
    const worry = worryMap[s.key] || { pre: 0, post: 0 };
    const rel = relMap[s.key] || { pre: 0, post: 0 };

    results.push({
      key: s.key, name: s.name, grade: s.grade, classNum: s.classNum,
      hasPre: s.pre.length > 0,
      hasPost: s.post.length > 0,
      pairedEligible: s.pre.length >= 2 && s.post.length >= 2,
      pre: { ...pre, worry: worry.pre, peerSelection: rel.pre },
      post: { ...post, worry: worry.post, peerSelection: rel.post },
    });
  });

  return results;
}

const DESCRIPTIVE_VARIABLES = [
  { key: 'comfortableHighRate', label: '편안&에너지↑ 비율(%)' },
  { key: 'comfortableLowRate', label: '편안&에너지↓ 비율(%)' },
  { key: 'uncomfortableHighRate', label: '불편&에너지↑ 비율(%)' },
  { key: 'uncomfortableLowRate', label: '불편&에너지↓ 비율(%)' },
  { key: 'comfortableRate', label: '편안 영역 비율(%)' },
  { key: 'uncomfortableRate', label: '불편 영역 비율(%)' },
  // 기존 Excel/데이터 소비자 호환용. 새 연구 화면의 주 분석에는 사용하지 않는다.
  { key: 'posRate', label: '기존 긍정 감정 비율(%)' },
  { key: 'negRate', label: '기존 부정 감정 비율(%)' },
  { key: 'intensity', label: '감정 강도(1-5)' },
  { key: 'diversity', label: '감정 다양성(종류 수)' },
  { key: 'count', label: '감정 기록 빈도(건)' },
  { key: 'worry', label: '고민 작성 빈도(건)' },
  { key: 'peerSelection', label: '교우 선택 횟수(건)' },
];

const FAMILY_META = [
  { key: 'joy', label: '기쁨' },
  { key: 'calm', label: '편안' },
  { key: 'sad', label: '슬픔' },
  { key: 'anger', label: '분노' },
  { key: 'worry', label: '걱정·두려움' },
  { key: 'neutral', label: '그 밖의 감정' },
];
const EMOTION_BY_NAME = new Map(EMOTION_CATALOG.map((emotion) => [emotion.name, emotion]));

export function calcEmotionFamilyComparison(emotionData, { preMonths, postMonths }, getMonthFromDate) {
  const summarize = (months) => {
    const records = emotionData.filter((record) => months.includes(getMonthFromDate(record.date)));
    const counts = Object.fromEntries(FAMILY_META.map(({ key }) => [key, 0]));
    const vocabulary = new Set();
    let classifiedTotal = 0;
    records.forEach((record) => {
      const emotion = EMOTION_BY_NAME.get(record.emotion);
      if (!emotion?.family) return;
      counts[emotion.family] += 1;
      vocabulary.add(emotion.name);
      classifiedTotal += 1;
    });
    return { counts, total: classifiedTotal, vocabularyCount: vocabulary.size };
  };
  const pre = summarize(preMonths);
  const post = summarize(postMonths);
  return {
    pre,
    post,
    rows: FAMILY_META.map(({ key, label }) => ({
      key,
      label,
      preCount: pre.counts[key],
      postCount: post.counts[key],
      preRate: pre.total ? (pre.counts[key] / pre.total) * 100 : 0,
      postRate: post.total ? (post.counts[key] / post.total) * 100 : 0,
    })),
  };
}

export function calcDescriptiveStats(studentStats, preMonths, postMonths) {
  const calc = (arr) => {
    const valid = arr.filter((v) => v !== null && v !== undefined);
    if (valid.length === 0) return { m: '-', sd: '-', mdn: '-', values: [] };
    const n = valid.length;
    const mean = valid.reduce((a, b) => a + b, 0) / n;
    const variance = valid.reduce((a, b) => a + (b - mean) ** 2, 0) / (n > 1 ? n - 1 : 1);
    const sd = Math.sqrt(variance);
    const sorted = [...valid].sort((a, b) => a - b);
    const median = n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)];
    return { m: mean.toFixed(2), sd: sd.toFixed(2), mdn: median.toFixed(2), values: valid };
  };

  const rows = DESCRIPTIVE_VARIABLES.map((v) => {
    const preVals = studentStats.map((s) => s.pre[v.key]);
    const postVals = studentStats.map((s) => s.post[v.key]);
    return {
      label: v.label, key: v.key,
      pre: calc(preVals), post: calc(postVals),
    };
  });

  return {
    rows,
    prePeriod: preMonths.length > 0 ? `${formatMonth(preMonths[0])} ~ ${formatMonth(preMonths[preMonths.length - 1])}` : '-',
    postPeriod: postMonths.length > 0 ? `${formatMonth(postMonths[0])} ~ ${formatMonth(postMonths[postMonths.length - 1])}` : '-',
  };
}

const PRE_POST_VARIABLES = [
  { key: 'posRate', label: '긍정 정서 비율(%)', favorable: 'higher', outcome: true },
  { key: 'negRate', label: '부정 정서 비율(%)', favorable: 'lower', outcome: true },
  { key: 'intensity', label: '평균 감정 강도(1-5)', favorable: 'neutral', outcome: false },
  { key: 'diversity', label: '표현한 감정 종류 수', favorable: 'neutral', outcome: false },
  { key: 'count', label: '감정 기록 수(건)', favorable: 'neutral', outcome: false },
];

// Wilcoxon 부호순위 검정 (간략 구현, 정규 근사)
export function wilcoxonTest(diffs) {
  const nonZero = diffs.filter((d) => Number.isFinite(d) && d !== 0);
  const n = nonZero.length;
  if (n < 3) return { W: 0, p: 1.0, z: 0, rankBiserial: 0, effectiveN: n };

  const ranked = nonZero
    .map((d) => ({ val: d, abs: Math.abs(d) }))
    .sort((a, b) => a.abs - b.abs)
    .map((d, i) => ({ ...d, rank: i + 1 }));

  let i = 0;
  let tieAdjustment = 0;
  while (i < ranked.length) {
    let j = i;
    while (j < ranked.length && ranked[j].abs === ranked[i].abs) j++;
    if (j > i + 1) {
      const tieSize = j - i;
      tieAdjustment += tieSize * (tieSize + 1) * (2 * tieSize + 1);
      const avgRank = (ranked[i].rank + ranked[j - 1].rank) / 2;
      for (let k = i; k < j; k++) ranked[k].rank = avgRank;
    }
    i = j;
  }

  const wPlus = ranked.filter((d) => d.val > 0).reduce((a, d) => a + d.rank, 0);
  const wMinus = ranked.filter((d) => d.val < 0).reduce((a, d) => a + d.rank, 0);
  const W = Math.min(wPlus, wMinus);

  const meanW = (n * (n + 1)) / 4;
  const varianceW = (n * (n + 1) * (2 * n + 1)) / 24 - tieAdjustment / 48;
  const sdW = Math.sqrt(Math.max(varianceW, 0));
  const centered = wPlus - meanW;
  const continuityCorrection = centered === 0 ? 0 : 0.5 * Math.sign(centered);
  const z = sdW > 0 ? (centered - continuityCorrection) / sdW : 0;
  const p = 2 * (1 - normalCDF(Math.abs(z)));
  const totalRank = (n * (n + 1)) / 2;
  const rankBiserial = totalRank > 0 ? (wPlus - wMinus) / totalRank : 0;

  return { W, p: Math.max(0.001, Math.min(1, p)), z, rankBiserial, effectiveN: n };
}

export function normalCDF(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327;
  const p = d * Math.exp((-x * x) / 2)
    * (0.3193815 * t - 0.3565638 * t * t + 1.781478 * t * t * t - 1.821256 * t * t * t * t + 1.3302744 * t * t * t * t * t);
  return x > 0 ? 1 - p : p;
}

function quantile(values, probability) {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return null;
  const position = (sorted.length - 1) * probability;
  const lowerIndex = Math.floor(position);
  const upperIndex = Math.ceil(position);
  if (lowerIndex === upperIndex) return sorted[lowerIndex];
  const weight = position - lowerIndex;
  return sorted[lowerIndex] + (sorted[upperIndex] - sorted[lowerIndex]) * weight;
}

export function calcPrePostComparison(studentStats) {
  return PRE_POST_VARIABLES.map((v) => {
    const pairs = studentStats
      .filter((s) => s.pairedEligible !== false && Number.isFinite(s.pre[v.key]) && Number.isFinite(s.post[v.key]))
      .map((s) => ({ pre: s.pre[v.key], post: s.post[v.key] }));

    if (pairs.length < 3) return { label: v.label, key: v.key, n: pairs.length, insufficient: true };

    const diffs = pairs.map((p) => p.post - p.pre);
    const preMean = pairs.reduce((a, p) => a + p.pre, 0) / pairs.length;
    const postMean = pairs.reduce((a, p) => a + p.post, 0) / pairs.length;
    const preSD = Math.sqrt(pairs.reduce((a, p) => a + (p.pre - preMean) ** 2, 0) / (pairs.length - 1));
    const postSD = Math.sqrt(pairs.reduce((a, p) => a + (p.post - postMean) ** 2, 0) / (pairs.length - 1));
    const diffMean = diffs.reduce((a, b) => a + b, 0) / diffs.length;

    const median = (values) => {
      const sorted = [...values].sort((a, b) => a - b);
      const middle = Math.floor(sorted.length / 2);
      return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
    };

    const preValues = pairs.map((pair) => pair.pre);
    const postValues = pairs.map((pair) => pair.post);
    const preQ1 = quantile(preValues, 0.25);
    const preQ3 = quantile(preValues, 0.75);
    const postQ1 = quantile(postValues, 0.25);
    const postQ3 = quantile(postValues, 0.75);
    const wilcoxon = wilcoxonTest(diffs);

    let effectLabel = '매우 작음';
    const absEffect = Math.abs(wilcoxon.rankBiserial);
    if (absEffect >= 0.5) effectLabel = '큼';
    else if (absEffect >= 0.3) effectLabel = '중간';
    else if (absEffect >= 0.1) effectLabel = '작음';

    const rawDirection = diffMean === 0 ? 'same' : diffMean > 0 ? 'higher' : 'lower';
    const favorableChange = v.favorable === 'neutral' || rawDirection === 'same'
      ? 'neutral'
      : rawDirection === v.favorable ? 'favorable' : 'unfavorable';

    return {
      label: v.label, key: v.key, n: pairs.length, favorable: v.favorable, outcome: v.outcome,
      preMean, preSD, postMean, postSD, diffMean,
      preMedian: median(preValues),
      postMedian: median(postValues),
      preQ1,
      preQ3,
      preIQR: preQ3 - preQ1,
      postQ1,
      postQ3,
      postIQR: postQ3 - postQ1,
      medianDiff: median(diffs),
      W: wilcoxon.W, p: wilcoxon.p,
      significant: wilcoxon.p < 0.05,
      z: wilcoxon.z,
      rankBiserial: wilcoxon.rankBiserial,
      effectiveN: wilcoxon.effectiveN,
      favorableChange,
      effectLabel, insufficient: false,
    };
  });
}

export function calcParticipationRate(months, studentData, emotionData, getMonthFromDate) {
  const totalStudents = studentData.length || 1;

  return months.map((month) => {
    const active = new Set();
    emotionData.filter((e) => getMonthFromDate(e.date) === month).forEach((e) => active.add(getStudentKey(e)));
    return {
      month, activeCount: active.size,
      totalStudents,
      rate: Math.round((active.size / totalStudents) * 100),
    };
  });
}

const CORRELATION_LABELS = ['긍정비율변화', '강도변화', '다양성변화', '기록빈도변화', '고민빈도변화'];
const CORRELATION_KEYS = [
  (s) => (s.post.posRate || 0) - (s.pre.posRate || 0),
  (s) => (s.post.intensity || 0) - (s.pre.intensity || 0),
  (s) => (s.post.diversity || 0) - (s.pre.diversity || 0),
  (s) => (s.post.count || 0) - (s.pre.count || 0),
  (s) => (s.post.worry || 0) - (s.pre.worry || 0),
];

export function spearmanCorr(x, y) {
  const n = x.length;
  if (n < 3) return 0;
  const rank = (arr) => {
    const sorted = arr.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
    const ranks = new Array(n);
    let i = 0;
    while (i < n) {
      let j = i;
      while (j < n && sorted[j].v === sorted[i].v) j++;
      const avg = (i + j + 1) / 2;
      for (let k = i; k < j; k++) ranks[sorted[k].i] = avg;
      i = j;
    }
    return ranks;
  };
  const rx = rank(x);
  const ry = rank(y);
  const d2 = rx.reduce((sum, r, i) => sum + (r - ry[i]) ** 2, 0);
  return 1 - (6 * d2) / (n * (n * n - 1));
}

export function calcCorrelationMatrix(studentStats) {
  const data = CORRELATION_KEYS.map((fn) => studentStats.map(fn));
  const matrix = [];

  for (let i = 0; i < data.length; i++) {
    matrix[i] = [];
    for (let j = 0; j < data.length; j++) {
      if (i === j) { matrix[i][j] = 1.0; continue; }
      matrix[i][j] = spearmanCorr(data[i], data[j]);
    }
  }

  return { labels: CORRELATION_LABELS, matrix };
}

// ─────────────────────────────────────────────────────────────────────────────
// 비율 변화 분석 (소표본 학급 단위 대응)
//
// 왜 필요한가: 학급 단위 분석은 N이 20~26명 수준이고, 두 시점 모두 기록이 있는 학생만
// 남기면 더 줄어든다. 이 규모에서는 유의성 검정의 검정력이 부족해 실제 변화가 있어도
// "유의하지 않음"으로 나오기 쉽다. 특히 Wilcoxon 부호순위 검정은 양측 α=.05에서
// n < 6이면 모든 학생이 같은 방향으로 변해도 최소 p값이 .05를 넘어(n=5일 때 2/2^5 ≈ .063)
// 유의 판정이 수학적으로 불가능하다. 따라서 유의성과 별개로 "각 영역에 몇 명(몇 %)이
// 있었고 사후에 어떻게 바뀌었는지"를 항상 산출해, 표본이 작아도 보고서를 쓸 수 있게 한다.
// N이 충분히 확보되면 기존 유의성 검정을 그대로 함께 해석한다.
// ─────────────────────────────────────────────────────────────────────────────

// 아래 두 상수는 research-analysis.js가 실제로 검정을 라우팅하는 기준과 같은 값이다
// (INFERENTIAL_MIN_N / EXACT_TEST_MAX_N). 화면 안내 문구와 실제 적용 방법이 어긋나면
// 안 되므로 값을 바꿀 때는 양쪽을 함께 고친다.

/** Wilcoxon 양측 검정이 유의에 도달할 수 있는 수학적 하한 (n=5는 최소 p ≈ .063). */
export const INFERENTIAL_MIN_N = 6;
/** 이 이하는 정확검정, 초과는 정규근사를 쓴다. */
export const EXACT_TEST_MAX_N = 25;

/**
 * 표본 크기로 "유의성을 따져도 되는 상황인지" 판정한다.
 * level: 'proportionOnly' | 'exploratory' | 'inferential'
 */
export function assessInferentialReadiness(n) {
  const size = Number.isFinite(n) ? n : 0;
  if (size < INFERENTIAL_MIN_N) {
    return {
      n: size, level: 'proportionOnly', canReachSignificance: false,
      label: '비율 변화로만 해석',
      method: '기술통계(영역별 인원·비율 변화)',
      methodNote: '유의성 검정을 적용하지 않습니다.',
      detail: `대응 표본이 ${size}명이어서 유의성 검정이 통계적으로 의미를 갖기 어렵습니다. `
        + `Wilcoxon 양측 검정은 ${INFERENTIAL_MIN_N}명 미만이면 모든 학생이 같은 방향으로 변해도 `
        + 'p값이 .05 아래로 내려갈 수 없습니다. 영역별 인원과 비율 변화를 근거로 서술하세요.',
    };
  }
  if (size <= EXACT_TEST_MAX_N) {
    return {
      n: size, level: 'exact', canReachSignificance: true,
      label: '정확검정 적용',
      method: '정확 Wilcoxon 부호순위 검정(전 순열 열거)',
      methodNote: '소표본이라 정규근사 대신 정확검정을 씁니다.',
      detail: `대응 표본이 ${size}명이므로 정규근사 대신 전 순열을 열거하는 정확검정을 적용했습니다. `
        + '정규근사는 이 크기에서 1종 오류율이 불안정합니다. 다만 검정력이 낮아 유의하지 '
        + '않게 나와도 변화가 없다는 뜻은 아니므로, 비율 변화를 함께 근거로 제시하세요.',
    };
  }
  return {
    n: size, level: 'normalApprox', canReachSignificance: true,
    label: '정규근사 적용',
    method: 'Wilcoxon 부호순위 검정(연속성·동순위 보정 정규근사)',
    methodNote: '대표본이라 정확검정이 수치적으로 불안정해 정규근사를 씁니다.',
    detail: `대응 표본이 ${size}명으로 ${EXACT_TEST_MAX_N}명을 넘어, 정확검정의 전 순열 계산이 `
      + '수치적으로 불안정해집니다. 연속성·동순위 보정을 적용한 정규근사를 사용했고 '
      + '유의성 결과를 함께 해석할 수 있습니다. 다만 비교집단이 없는 설계이므로 인과로 단정하지 않습니다.',
  };
}

const QUADRANT_META = [
  { id: 'comfortableHigh', key: 'comfortableHighRate', label: '편안&에너지↑' },
  { id: 'comfortableLow', key: 'comfortableLowRate', label: '편안&에너지↓' },
  { id: 'uncomfortableHigh', key: 'uncomfortableHighRate', label: '불편&에너지↑' },
  { id: 'uncomfortableLow', key: 'uncomfortableLowRate', label: '불편&에너지↓' },
];

/** 편안 영역 비율 구간. 앱이 이미 쓰는 70/50/30 절단점(calcMonthlyRiskDistribution)을 재사용한다. */
const COMFORT_BANDS = [
  { id: 'high', label: '편안 70% 이상', min: 70, note: '기록 대부분이 편안 영역' },
  { id: 'mid', label: '편안 50~70%', min: 50, note: '편안이 우세' },
  { id: 'low', label: '편안 30~50%', min: 30, note: '편안과 불편이 혼재' },
  { id: 'watch', label: '편안 30% 미만', min: 0, note: '불편 영역이 우세 — 개별 확인 권장' },
];

function participantsOf(studentStats, period) {
  return studentStats.filter((student) => Number(student?.[period]?.count) > 0);
}

function buildDistributionRows(meta, preCounts, postCounts, preTotal, postTotal) {
  return meta.map(({ id, label, note }) => {
    const preCount = preCounts[id] || 0;
    const postCount = postCounts[id] || 0;
    const preRate = preTotal ? (preCount / preTotal) * 100 : null;
    const postRate = postTotal ? (postCount / postTotal) * 100 : null;
    return {
      id, label, note,
      preCount, postCount, preRate, postRate,
      countDelta: postCount - preCount,
      rateDelta: preRate === null || postRate === null ? null : postRate - preRate,
    };
  });
}

/** 학생별 '주 영역'(비율이 가장 높은 4영역)을 정해, 각 영역에 몇 명(몇 %)이 있는지 사전·사후로 센다. */
export function calcDominantAreaChange(studentStats = []) {
  const classify = (metrics) => {
    const values = QUADRANT_META
      .map(({ id, key }) => ({ id, value: Number(metrics?.[key]) }))
      .filter((item) => Number.isFinite(item.value));
    if (!values.length) return null;
    const max = Math.max(...values.map((item) => item.value));
    if (max <= 0) return null;
    const top = values.filter((item) => item.value === max);
    // 기록 수가 적으면 동률이 실제로 생긴다(예: 2건이 서로 다른 영역이면 50:50).
    // 임의로 하나를 고르면 사실을 왜곡하므로 별도 '혼합' 분류로 둔다.
    return top.length === 1 ? top[0].id : 'mixed';
  };

  const tally = (period) => {
    const counts = {};
    participantsOf(studentStats, period).forEach((student) => {
      const id = classify(student[period]);
      if (!id) return;
      counts[id] = (counts[id] || 0) + 1;
    });
    return counts;
  };

  const preCounts = tally('pre');
  const postCounts = tally('post');
  const preTotal = Object.values(preCounts).reduce((sum, value) => sum + value, 0);
  const postTotal = Object.values(postCounts).reduce((sum, value) => sum + value, 0);
  const meta = [...QUADRANT_META, { id: 'mixed', label: '동률(혼합)', note: '가장 높은 영역이 둘 이상' }];

  return {
    preTotal,
    postTotal,
    rows: buildDistributionRows(meta, preCounts, postCounts, preTotal, postTotal)
      .filter((row) => row.id !== 'mixed' || row.preCount || row.postCount),
  };
}

/** 편안 영역 비율 구간별로 몇 명(몇 %)이 있는지 사전·사후로 센다. */
export function calcComfortBandChange(studentStats = []) {
  const classify = (metrics) => {
    const value = Number(metrics?.comfortableRate);
    if (!Number.isFinite(value)) return null;
    return (COMFORT_BANDS.find((band) => value >= band.min) || COMFORT_BANDS[COMFORT_BANDS.length - 1]).id;
  };

  const tally = (period) => {
    const counts = {};
    participantsOf(studentStats, period).forEach((student) => {
      const id = classify(student[period]);
      if (!id) return;
      counts[id] = (counts[id] || 0) + 1;
    });
    return counts;
  };

  const preCounts = tally('pre');
  const postCounts = tally('post');
  const preTotal = Object.values(preCounts).reduce((sum, value) => sum + value, 0);
  const postTotal = Object.values(postCounts).reduce((sum, value) => sum + value, 0);

  return {
    preTotal,
    postTotal,
    rows: buildDistributionRows(COMFORT_BANDS, preCounts, postCounts, preTotal, postTotal),
  };
}

/** 화면·보고서가 함께 쓰는 비율 변화 묶음. pairedN은 유의성 해석 가능 여부 판정에 쓴다. */
export function calcProportionChangeSummary(studentStats = [], pairedN = 0) {
  return {
    readiness: assessInferentialReadiness(pairedN),
    dominantArea: calcDominantAreaChange(studentStats),
    comfortBand: calcComfortBandChange(studentStats),
  };
}

// RCI(Reliable Change Index) — 긍정 감정 비율 기준, 검사-재검사 신뢰도 r=0.80 가정.
export function calcRCI(studentStats) {
  const pairs = studentStats.filter((s) => s.pre.posRate !== null && s.post.posRate !== null);
  if (pairs.length < 3) return { improved: 0, stable: 0, worsened: 0, details: [], sdPre: 0, se: 0 };

  const preVals = pairs.map((s) => s.pre.posRate);
  const preMean = preVals.reduce((a, b) => a + b, 0) / preVals.length;
  const preSD = Math.sqrt(preVals.reduce((a, b) => a + (b - preMean) ** 2, 0) / (preVals.length - 1));

  const rxx = 0.8;
  const SEmeas = preSD * Math.sqrt(1 - rxx);
  const Sdiff = Math.sqrt(2 * SEmeas ** 2);

  let improved = 0;
  let stable = 0;
  let worsened = 0;
  const details = pairs.map((s) => {
    const change = s.post.posRate - s.pre.posRate;
    const rci = Sdiff > 0 ? change / Sdiff : 0;
    let category = 'stable';
    if (rci >= 1.96) { category = 'improved'; improved++; }
    else if (rci <= -1.96) { category = 'worsened'; worsened++; }
    else { stable++; }
    return { ...s, change, rci, category };
  });

  return { improved, stable, worsened, details, sdPre: preSD, se: SEmeas };
}
