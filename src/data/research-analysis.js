import { buildNetworkModel } from './relationship-network.js';
import { getPersonalityQuestionsForAnswerCount } from './personality-questions-bank.js';

const BIG_FIVE = [
  ['extraversion', '외향성'],
  ['agreeableness', '친화성'],
  ['conscientiousness', '성실성'],
  ['neuroticism', '신경성'],
  ['openness', '개방성'],
];

const SCT_DOMAINS = [
  ['family', '가족'], ['social', '사회'], ['school', '학교'], ['self', '자기'],
];

function mean(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function sampleSD(values) {
  if (values.length < 2) return 0;
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1));
}

function sampleVariance(values) {
  const sd = sampleSD(values);
  return sd * sd;
}

function pearsonCorrelation(left, right) {
  if (left.length < 2 || left.length !== right.length) return 0;
  const leftMean = mean(left);
  const rightMean = mean(right);
  const numerator = left.reduce((sum, value, index) => sum + ((value - leftMean) * (right[index] - rightMean)), 0);
  const leftSS = left.reduce((sum, value) => sum + ((value - leftMean) ** 2), 0);
  const rightSS = right.reduce((sum, value) => sum + ((value - rightMean) ** 2), 0);
  const denominator = Math.sqrt(leftSS * rightSS);
  return denominator ? numerator / denominator : 0;
}

function logGamma(value) {
  const coefficients = [
    676.5203681218851, -1259.1392167224028, 771.3234287776531,
    -176.6150291621406, 12.507343278686905, -0.13857109526572012,
    9.984369578019572e-6, 1.5056327351493116e-7,
  ];
  if (value < 0.5) return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * value)) - logGamma(1 - value);
  let x = 0.9999999999998099;
  const z = value - 1;
  coefficients.forEach((coefficient, index) => { x += coefficient / (z + index + 1); });
  const t = z + coefficients.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + ((z + 0.5) * Math.log(t)) - t + Math.log(x);
}

function betaContinuedFraction(a, b, x) {
  const maxIterations = 200;
  const epsilon = 3e-12;
  const floor = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - ((qab * x) / qap);
  if (Math.abs(d) < floor) d = floor;
  d = 1 / d;
  let result = d;
  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    const even = 2 * iteration;
    let numerator = (iteration * (b - iteration) * x) / ((qam + even) * (a + even));
    d = 1 + (numerator * d);
    if (Math.abs(d) < floor) d = floor;
    c = 1 + (numerator / c);
    if (Math.abs(c) < floor) c = floor;
    d = 1 / d;
    result *= d * c;

    numerator = -((a + iteration) * (qab + iteration) * x) / ((a + even) * (qap + even));
    d = 1 + (numerator * d);
    if (Math.abs(d) < floor) d = floor;
    c = 1 + (numerator / c);
    if (Math.abs(c) < floor) c = floor;
    d = 1 / d;
    const delta = d * c;
    result *= delta;
    if (Math.abs(delta - 1) < epsilon) break;
  }
  return result;
}

function regularizedBeta(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b)
    + (a * Math.log(x)) + (b * Math.log(1 - x)));
  if (x < (a + 1) / (a + b + 2)) return (front * betaContinuedFraction(a, b, x)) / a;
  return 1 - ((front * betaContinuedFraction(b, a, 1 - x)) / b);
}

function studentTCDF(value, degreesOfFreedom) {
  if (!Number.isFinite(value) || !Number.isFinite(degreesOfFreedom) || degreesOfFreedom <= 0) return null;
  const beta = regularizedBeta(degreesOfFreedom / (degreesOfFreedom + (value * value)), degreesOfFreedom / 2, 0.5);
  return value >= 0 ? 1 - (beta / 2) : beta / 2;
}

function studentTCritical(probability, degreesOfFreedom) {
  let low = 0;
  let high = 20;
  for (let iteration = 0; iteration < 100; iteration++) {
    const midpoint = (low + high) / 2;
    if (studentTCDF(midpoint, degreesOfFreedom) < probability) low = midpoint;
    else high = midpoint;
  }
  return (low + high) / 2;
}

function quantile(values, probability) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * probability;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

function median(values) {
  return quantile(values, 0.5);
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function pairedMedianBootstrapCI(diffs, iterations = 2000) {
  const values = diffs.filter(Number.isFinite);
  if (values.length < 3) return { low: null, high: null, method: '산출 불가' };
  const seed = values.reduce((acc, value, index) => acc + Math.round(Math.abs(value) * 1000) * (index + 1), values.length * 7919);
  const random = seededRandom(seed);
  const estimates = [];
  for (let iteration = 0; iteration < iterations; iteration++) {
    const sample = [];
    for (let index = 0; index < values.length; index++) {
      sample.push(values[Math.floor(random() * values.length)]);
    }
    estimates.push(median(sample));
  }
  return {
    low: quantile(estimates, 0.025),
    high: quantile(estimates, 0.975),
    method: '대응 변화량 중앙값 백분위 부트스트랩',
  };
}

function averageRanks(values) {
  const ranked = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const output = new Array(values.length);
  let start = 0;
  while (start < ranked.length) {
    let end = start + 1;
    while (end < ranked.length && ranked[end].value === ranked[start].value) end++;
    const rank = (start + 1 + end) / 2;
    for (let index = start; index < end; index++) output[ranked[index].index] = rank;
    start = end;
  }
  return output;
}

// ─────────────────────────────────────────────────────────────────────────────
// 표본 크기별 검정 방법 선택 기준
//
// 문헌 표준을 코드로 옮긴 것이다. 하나의 방법을 모든 N에 쓰면 양쪽 끝에서 다 틀린다.
//  · N이 아주 작으면: 양측 α=.05에 도달할 수 없다. Wilcoxon 부호순위·부호검정 모두
//    최소 p가 2/2^n이라 n=5면 .0625 > .05다. 즉 전원이 같은 방향으로 변해도 유의가
//    나올 수 없다. 이 구간에서 검정을 돌려 "유의하지 않음"으로 적으면 없는 결론을
//    만드는 것이므로, 검정을 실시하지 않고 기술통계(영역별 인원·비율)로만 보고한다.
//  · N이 작지만 검정 가능하면: 정확검정(전 순열 열거)을 쓴다. 정규근사는 n이 25 안팎
//    아래에서 1종 오류율이 불안정하다.
//  · N이 커지면: 정확검정이 수치적으로 깨진다. 2^n은 n≥1024에서 Infinity가 되어
//    p가 0으로 나오고(전부 유의), McNemar의 0.5^discordant도 0으로 내려가 NaN이 된다.
//    이 구간은 정규근사(연속성·동순위 보정)가 이론적으로도 타당하고 안전하다.
// ─────────────────────────────────────────────────────────────────────────────

/** 양측 α=.05에 도달할 수 있는 하한. 이 미만은 검정을 실시하지 않는다. */
export const INFERENTIAL_MIN_N = 6;
/** 이 이하는 정확검정, 초과는 정규근사. */
export const EXACT_TEST_MAX_N = 25;
/** McNemar를 정확(이항)으로 계산할 불일치쌍 상한. 초과 시 연속성 보정 카이제곱. */
export const MCNEMAR_EXACT_MAX_DISCORDANT = 25;

/** 표준정규 누적분포 (Zelen & Severo 근사). */
export function standardNormalCDF(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327;
  const poly = 0.3193815 * t - 0.3565638 * t * t + 1.781478 * t ** 3
    - 1.821256 * t ** 4 + 1.3302744 * t ** 5;
  const upper = d * Math.exp((-x * x) / 2) * poly;
  return x > 0 ? 1 - upper : upper;
}

/** 대표본용 Wilcoxon 부호순위 정규근사 — 연속성 보정 + 동순위 분산 보정. */
export function normalApproxWilcoxonSignedRank(diffs) {
  const nonZero = diffs.filter((value) => Number.isFinite(value) && value !== 0);
  const n = nonZero.length;
  if (!n) return { W: 0, p: 1, rankBiserial: 0, effectiveN: 0, exact: false };
  const ranks = averageRanks(nonZero.map(Math.abs));
  const wPlus = ranks.reduce((sum, rank, index) => sum + (nonZero[index] > 0 ? rank : 0), 0);
  const totalRank = (n * (n + 1)) / 2;
  const wMinus = totalRank - wPlus;

  // 동순위 보정: 같은 절댓값 묶음 크기 t마다 (t^3 - t)를 누적해 분산에서 제거한다.
  const counts = new Map();
  ranks.forEach((rank) => counts.set(rank, (counts.get(rank) || 0) + 1));
  let tieCorrection = 0;
  counts.forEach((size) => { if (size > 1) tieCorrection += size ** 3 - size; });

  const meanW = totalRank / 2;
  const variance = (n * (n + 1) * (2 * n + 1)) / 24 - tieCorrection / 48;
  const sd = Math.sqrt(Math.max(variance, 0));
  const centered = wPlus - meanW;
  const continuity = centered === 0 ? 0 : 0.5 * Math.sign(centered);
  const z = sd > 0 ? (centered - continuity) / sd : 0;
  return {
    W: Math.min(wPlus, wMinus),
    p: Math.max(0, Math.min(1, 2 * (1 - standardNormalCDF(Math.abs(z))))),
    z,
    rankBiserial: totalRank ? (wPlus - wMinus) / totalRank : 0,
    effectiveN: n,
    exact: false,
  };
}

/**
 * 표본 크기에 맞는 Wilcoxon 검정을 골라 실행한다.
 * tier: 'belowMinimum'(검정 미실시) | 'exact' | 'normalApprox'
 */
export function selectWilcoxonSignedRank(diffs) {
  const effectiveN = diffs.filter((value) => Number.isFinite(value) && value !== 0).length;
  if (effectiveN < INFERENTIAL_MIN_N) {
    const base = exactWilcoxonSignedRank(diffs);
    return {
      ...base,
      p: null,
      tier: 'belowMinimum',
      testName: '검정 미실시(기술통계로 해석)',
      testNote: `유효 대응 ${effectiveN}쌍은 양측 α=.05에 도달할 수 없어(최소 p = 2/2^${effectiveN}) 검정을 실시하지 않았습니다.`,
    };
  }
  if (effectiveN <= EXACT_TEST_MAX_N) {
    return {
      ...exactWilcoxonSignedRank(diffs),
      tier: 'exact',
      testName: '정확 Wilcoxon 부호순위 검정',
      testNote: `유효 대응 ${effectiveN}쌍으로 전 순열을 열거한 정확검정을 적용했습니다.`,
    };
  }
  return {
    ...normalApproxWilcoxonSignedRank(diffs),
    tier: 'normalApprox',
    testName: 'Wilcoxon 부호순위 검정(정규근사)',
    testNote: `유효 대응 ${effectiveN}쌍으로 정확검정은 수치적으로 불안정해 연속성·동순위 보정 정규근사를 적용했습니다.`,
  };
}

export function exactWilcoxonSignedRank(diffs) {
  const nonZero = diffs.filter((value) => Number.isFinite(value) && value !== 0);
  const n = nonZero.length;
  if (!n) return { W: 0, p: 1, rankBiserial: 0, effectiveN: 0, exact: true };
  const ranks = averageRanks(nonZero.map(Math.abs));
  const scaledRanks = ranks.map((rank) => Math.round(rank * 2));
  const totalScaled = scaledRanks.reduce((sum, rank) => sum + rank, 0);
  const observedPlus = scaledRanks.reduce((sum, rank, index) => sum + (nonZero[index] > 0 ? rank : 0), 0);
  const distribution = new Float64Array(totalScaled + 1);
  distribution[0] = 1;
  let reachable = 0;
  for (const rank of scaledRanks) {
    for (let sum = reachable; sum >= 0; sum--) {
      if (distribution[sum]) distribution[sum + rank] += distribution[sum];
    }
    reachable += rank;
  }
  const totalAssignments = 2 ** n;
  let lower = 0;
  let upper = 0;
  for (let sum = 0; sum <= totalScaled; sum++) {
    if (sum <= observedPlus) lower += distribution[sum];
    if (sum >= observedPlus) upper += distribution[sum];
  }
  const wPlus = observedPlus / 2;
  const totalRank = totalScaled / 2;
  const wMinus = totalRank - wPlus;
  return {
    W: Math.min(wPlus, wMinus),
    p: Math.min(1, (2 * Math.min(lower, upper)) / totalAssignments),
    rankBiserial: totalRank ? (wPlus - wMinus) / totalRank : 0,
    effectiveN: n,
    exact: true,
  };
}

function effectLabel(value) {
  const effect = Math.abs(value || 0);
  if (effect >= 0.5) return '큼';
  if (effect >= 0.3) return '중간';
  if (effect >= 0.1) return '작음';
  return '매우 작음';
}

function hedgesEffectLabel(value) {
  const effect = Math.abs(value || 0);
  if (effect >= 0.8) return '큼';
  if (effect >= 0.5) return '중간';
  if (effect >= 0.2) return '작음';
  return '매우 작음';
}

// Welch-type partially overlapping samples test (Derrick et al., 2017).
export function partiallyOverlappingNumericResult({ key, label, family, observations, favorable = 'neutral', outcome = false }) {
  const clean = observations.map((observation) => ({
    pre: Number.isFinite(observation.pre) ? observation.pre : null,
    post: Number.isFinite(observation.post) ? observation.post : null,
  })).filter((observation) => observation.pre !== null || observation.post !== null);
  const paired = clean.filter((observation) => observation.pre !== null && observation.post !== null);
  const preOnly = clean.filter((observation) => observation.pre !== null && observation.post === null).map((observation) => observation.pre);
  const postOnly = clean.filter((observation) => observation.pre === null && observation.post !== null).map((observation) => observation.post);
  const pre = [...paired.map((observation) => observation.pre), ...preOnly];
  const post = [...paired.map((observation) => observation.post), ...postOnly];
  const base = {
    key, label, family, outcome,
    n: clean.length,
    preN: pre.length,
    postN: post.length,
    pairedN: paired.length,
    preOnlyN: preOnly.length,
    postOnlyN: postOnly.length,
  };
  if (pre.length < 2 || post.length < 2) {
    return { ...base, insufficient: true };
  }

  const preVariance = sampleVariance(pre);
  const postVariance = sampleVariance(post);
  const preSD = Math.sqrt(preVariance);
  const postSD = Math.sqrt(postVariance);
  const hasUsablePairing = paired.length >= 2;
  const correlation = hasUsablePairing ? pearsonCorrelation(
    paired.map((observation) => observation.pre),
    paired.map((observation) => observation.post),
  ) : 0;
  const covarianceTerm = (2 * correlation * paired.length * preSD * postSD) / (pre.length * post.length);
  const standardErrorSquared = (preVariance / pre.length) + (postVariance / post.length) - covarianceTerm;
  const standardError = Math.sqrt(Math.max(standardErrorSquared, 0));
  const diffMean = mean(post) - mean(pre);
  const nonInferential = standardError <= Number.EPSILON && diffMean !== 0;
  const statistic = standardError ? diffMean / standardError : (diffMean === 0 ? 0 : Math.sign(diffMean) * Infinity);
  const preComponent = preVariance / pre.length;
  const postComponent = postVariance / post.length;
  const welchDf = ((preComponent + postComponent) ** 2)
    / (((preComponent ** 2) / (pre.length - 1)) + ((postComponent ** 2) / (post.length - 1)));
  const unpairedN = preOnly.length + postOnly.length;
  const degreesOfFreedom = hasUsablePairing
    ? unpairedN
      ? (paired.length - 1)
        + (((welchDf - paired.length + 1) / (unpairedN + (2 * paired.length))) * unpairedN)
      : paired.length - 1
    : welchDf;
  const rawP = nonInferential
    ? null
    : Number.isFinite(statistic)
      ? Math.min(1, 2 * (1 - studentTCDF(Math.abs(statistic), degreesOfFreedom)))
      : 0;
  const critical = studentTCritical(0.975, degreesOfFreedom);
  const pooledScale = Math.sqrt((preVariance + postVariance) / 2);
  const correction = 1 - (3 / ((4 * (pre.length + post.length)) - 9));
  const hedgesG = pooledScale ? correction * (diffMean / pooledScale) : (diffMean === 0 ? 0 : null);
  const rawDirection = diffMean === 0 ? 'same' : diffMean > 0 ? 'higher' : 'lower';
  const favorableChange = favorable === 'neutral' || rawDirection === 'same'
    ? 'neutral'
    : rawDirection === favorable ? 'favorable' : 'unfavorable';

  const testName = nonInferential
    ? '분산 0 · 추론 불가'
    : !hasUsablePairing
    ? 'Welch 독립표본 t 검정'
    : unpairedN
      ? 'Welch형 부분중첩 표본 t 검정'
      : '대응표본 t 검정';

  return {
    ...base,
    insufficient: false,
    preMean: mean(pre), preSD, postMean: mean(post), postSD, diffMean,
    ciLow: nonInferential ? null : diffMean - (critical * standardError),
    ciHigh: nonInferential ? null : diffMean + (critical * standardError),
    t: nonInferential ? null : statistic,
    df: degreesOfFreedom,
    rawP,
    p: rawP,
    adjustedP: rawP,
    hedgesG,
    effectLabel: Number.isFinite(hedgesG) ? hedgesEffectLabel(hedgesG) : '산출 불가',
    correlation,
    testName,
    nonInferential,
    favorableChange,
    significant: Number.isFinite(rawP) && rawP < 0.05,
  };
}

export function pairedNumericResult({ key, label, family, pairs, favorable = 'neutral', outcome = false }) {
  const cleanPairs = pairs.filter((pair) => Number.isFinite(pair.pre) && Number.isFinite(pair.post));
  if (cleanPairs.length < 3) return { key, label, family, n: cleanPairs.length, insufficient: true };
  const pre = cleanPairs.map((pair) => pair.pre);
  const post = cleanPairs.map((pair) => pair.post);
  const diffs = cleanPairs.map((pair) => pair.post - pair.pre);
  // 표본 크기에 따라 검정 방법이 달라진다(선택 근거는 selectWilcoxonSignedRank 위 주석 참고).
  const test = selectWilcoxonSignedRank(diffs);
  const ci = pairedMedianBootstrapCI(diffs);
  const diffMean = mean(diffs);
  const rawDirection = diffMean === 0 ? 'same' : diffMean > 0 ? 'higher' : 'lower';
  const favorableChange = favorable === 'neutral' || rawDirection === 'same'
    ? 'neutral'
    : rawDirection === favorable ? 'favorable' : 'unfavorable';
  return {
    key, label, family, outcome, n: cleanPairs.length, insufficient: false,
    preMean: mean(pre), preSD: sampleSD(pre), postMean: mean(post), postSD: sampleSD(post), diffMean,
    preMedian: median(pre), postMedian: median(post), medianDiff: median(diffs),
    preIQR: quantile(pre, 0.75) - quantile(pre, 0.25),
    postIQR: quantile(post, 0.75) - quantile(post, 0.25),
    ciLow: ci.low, ciHigh: ci.high, ciMethod: ci.method,
    W: test.W, p: test.p, rawP: test.p, adjustedP: test.p,
    rankBiserial: test.rankBiserial, effectLabel: effectLabel(test.rankBiserial),
    effectiveN: test.effectiveN,
    testName: test.testName, testNote: test.testNote, testTier: test.tier,
    // 검정을 실시하지 않은 구간은 '유의하지 않음'이 아니라 '판정 보류'로 다뤄야 한다.
    // p가 null이면 significant는 항상 false이고, 화면·보고서는 testTier로 문구를 가른다.
    nonInferential: test.tier === 'belowMinimum',
    favorableChange, significant: Number.isFinite(test.p) && test.p < 0.05,
  };
}

export function holmAdjust(results) {
  const eligible = results.filter((result) => !result.insufficient && Number.isFinite(result.rawP));
  const sorted = [...eligible].sort((a, b) => a.rawP - b.rawP);
  let previous = 0;
  sorted.forEach((result, index) => {
    const adjusted = Math.min(1, result.rawP * (sorted.length - index));
    result.adjustedP = Math.max(previous, adjusted);
    result.significant = result.adjustedP < 0.05;
    previous = result.adjustedP;
  });
  return results;
}

function binomialCoefficient(n, k) {
  let result = 1;
  for (let index = 1; index <= k; index++) result = (result * (n - index + 1)) / index;
  return result;
}

export function exactMcNemar(preFlags, postFlags) {
  let preOnly = 0;
  let postOnly = 0;
  for (let index = 0; index < Math.min(preFlags.length, postFlags.length); index++) {
    if (preFlags[index] && !postFlags[index]) preOnly++;
    if (!preFlags[index] && postFlags[index]) postOnly++;
  }
  const discordant = preOnly + postOnly;
  if (!discordant) {
    return { preOnly, postOnly, discordant, p: 1, exact: true, testName: '정확 McNemar 검정' };
  }
  // 불일치쌍이 많으면 이항 정확계산이 수치적으로 깨진다(0.5^discordant가 0으로,
  // binomialCoefficient가 Infinity로 가서 곱이 NaN). 그 구간은 연속성 보정 카이제곱을 쓴다.
  if (discordant > MCNEMAR_EXACT_MAX_DISCORDANT) {
    const chiSquare = ((Math.abs(preOnly - postOnly) - 1) ** 2) / discordant;
    const z = Math.sqrt(Math.max(chiSquare, 0));
    return {
      preOnly, postOnly, discordant,
      p: Math.max(0, Math.min(1, 2 * (1 - standardNormalCDF(z)))),
      chiSquare, exact: false,
      testName: 'McNemar 검정(연속성 보정 카이제곱)',
    };
  }
  const tail = Math.min(preOnly, postOnly);
  let probability = 0;
  for (let count = 0; count <= tail; count++) probability += binomialCoefficient(discordant, count) * (0.5 ** discordant);
  return {
    preOnly, postOnly, discordant,
    p: Math.min(1, probability * 2), exact: true,
    testName: '정확 McNemar 검정',
  };
}

export function canonicalStudentKey(record, students) {
  const studentId = record?.studentId;
  const matched = studentId ? students.find((student) => student.id === studentId) : null;
  const source = matched || record?.student || record?.studentInfo || record || {};
  const grade = source.grade ?? record?.grade;
  const classNum = source.class ?? record?.class;
  const number = source.number ?? source.studentNumber ?? record?.studentNumber ?? record?.number;
  return `${grade || ''}-${classNum || ''}-${number || ''}`;
}

export function getTestRecordDate(record) {
  return record.date || record.createdAt || record.timestamp;
}

export function latestByStudent(records, month, students, getMonthFromDate) {
  const selected = new Map();
  records.filter((record) => getMonthFromDate(getTestRecordDate(record)) === month)
    .sort((a, b) => String(a.timestamp || a.createdAt || a.date || '').localeCompare(String(b.timestamp || b.createdAt || b.date || '')))
    .forEach((record) => selected.set(canonicalStudentKey(record, students), record));
  return selected;
}

export function buildBigFiveResults({ personalityTests, students, preMonth, postMonth, getMonthFromDate }) {
  const pre = latestByStudent(personalityTests, preMonth, students, getMonthFromDate);
  const post = latestByStudent(personalityTests, postMonth, students, getMonthFromDate);
  return BIG_FIVE.map(([key, label]) => {
    const pairs = [];
    pre.forEach((preRecord, studentKey) => {
      const postRecord = post.get(studentKey);
      if (postRecord) pairs.push({ pre: Number(preRecord.scores?.[key]), post: Number(postRecord.scores?.[key]) });
    });
    return pairedNumericResult({ key: `big5-${key}`, label, family: 'personality', pairs });
  });
}

export function buildBigFiveCompositionResults({ personalityTests, students, preMonth, postMonth, getMonthFromDate }) {
  const pre = latestByStudent(personalityTests, preMonth, students, getMonthFromDate);
  const post = latestByStudent(personalityTests, postMonth, students, getMonthFromDate);
  const studentKeys = new Set([...pre.keys(), ...post.keys()]);
  const scoreOf = (record, key) => {
    const value = record?.scores?.[key];
    return value === null || value === undefined || value === '' ? null : Number(value);
  };
  return BIG_FIVE.map(([key, label]) => partiallyOverlappingNumericResult({
    key: `composition-big5-${key}`,
    label,
    family: 'personality-composition',
    observations: [...studentKeys].map((studentKey) => ({
      pre: scoreOf(pre.get(studentKey), key),
      post: scoreOf(post.get(studentKey), key),
    })),
  }));
}

function cronbachAlpha(rows) {
  if (rows.length < 3 || rows[0]?.length < 2) return null;
  const itemCount = rows[0].length;
  const itemVariances = Array.from({ length: itemCount }, (_, itemIndex) => sampleSD(rows.map((row) => row[itemIndex])) ** 2);
  const totals = rows.map((row) => row.reduce((sum, value) => sum + value, 0));
  const totalVariance = sampleSD(totals) ** 2;
  if (!Number.isFinite(totalVariance) || totalVariance === 0) return null;
  return (itemCount / (itemCount - 1)) * (1 - itemVariances.reduce((sum, value) => sum + value, 0) / totalVariance);
}

// 레코드별 answers 길이로 문항표 버전(44=구버전, 60=현행)을 해석해 채점한다.
// Cronbach α는 문항 수가 같은 행끼리만 계산할 수 있으므로, 버전이 섞여 있으면
// 행 수가 가장 많은 버전 그룹으로 계산한다.
function reliabilityForRecords(records) {
  return BIG_FIVE.map(([key, label]) => {
    const rowGroups = new Map(); // itemCount -> rows
    records.forEach((record) => {
      const answers = Array.isArray(record.answers) ? record.answers : [];
      const questions = getPersonalityQuestionsForAnswerCount(answers.length);
      if (questions.length !== answers.length) return;
      const values = questions
        .map((question, index) => ({ question, index }))
        .filter(({ question }) => question.dimension === key)
        .map(({ question, index }) => {
          const raw = Number(answers[index]);
          return question.reverse && Number.isFinite(raw) ? 6 - raw : raw;
        });
      if (!values.every((value) => Number.isFinite(value) && value >= 1 && value <= 5)) return;
      if (!rowGroups.has(values.length)) rowGroups.set(values.length, []);
      rowGroups.get(values.length).push(values);
    });
    const rows = [...rowGroups.values()].sort((a, b) => b.length - a.length)[0] || [];
    return { key, label, n: rows.length, alpha: cronbachAlpha(rows) };
  });
}

export function buildBigFiveReliability({ personalityTests, students, preMonth, postMonth, getMonthFromDate }) {
  const pre = [...latestByStudent(personalityTests, preMonth, students, getMonthFromDate).values()];
  const post = [...latestByStudent(personalityTests, postMonth, students, getMonthFromDate).values()];
  const preReliability = new Map(reliabilityForRecords(pre).map((row) => [row.key, row]));
  const postReliability = new Map(reliabilityForRecords(post).map((row) => [row.key, row]));
  return BIG_FIVE.map(([key, label]) => ({
    key, label,
    preN: preReliability.get(key).n,
    postN: postReliability.get(key).n,
    preAlpha: preReliability.get(key).alpha,
    postAlpha: postReliability.get(key).alpha,
  }));
}

export function buildRelationshipResults({ students, relationshipData, preMonth, postMonth }) {
  const pre = buildNetworkModel({ students, results: relationshipData, month: preMonth });
  const post = buildNetworkModel({ students, results: relationshipData, month: postMonth });
  const positiveCount = (model) => model.pairs.filter((pair) => pair.kind === 'positive').length;
  const reciprocity = (model) => {
    const positive = positiveCount(model);
    return positive ? (model.stats.mutualPairCount * 2 / positive) * 100 : 0;
  };
  const rows = [
    { key: 'reciprocity', label: '상호선택 비율', pre: reciprocity(pre), post: reciprocity(post), unit: '%' },
    { key: 'positive', label: '긍정 선택 관계', pre: positiveCount(pre), post: positiveCount(post), unit: '건' },
    { key: 'avoid', label: '부정 지목 관계', pre: pre.stats.avoidCount, post: post.stats.avoidCount, unit: '건' },
  ].map((row) => ({ ...row, delta: row.post - row.pre }));
  return { rows, preParticipants: pre.stats.participatedCount, postParticipants: post.stats.participatedCount };
}

function statusDistribution(records, domain) {
  const counts = { excellent: 0, good: 0, needs_attention: 0, needs_support: 0 };
  records.forEach((record) => {
    const status = record.analysis?.categoryStatus?.[domain];
    if (status in counts) counts[status]++;
  });
  return counts;
}

function formatStatusDistribution(counts) {
  const labels = { excellent: '강점', good: '양호', needs_attention: '관찰', needs_support: '지원' };
  const parts = Object.entries(counts).filter(([, count]) => count > 0).map(([key, count]) => `${labels[key]} ${count}명`);
  return parts.join(' · ') || '분류 자료 없음';
}

export function buildQualitativeResults({ sctTests, htpTests, preMonth, postMonth, getMonthFromDate }) {
  const inMonth = (records, month) => records.filter((record) => getMonthFromDate(getTestRecordDate(record)) === month);
  const preSct = inMonth(sctTests, preMonth);
  const postSct = inMonth(sctTests, postMonth);
  const preHtp = inMonth(htpTests, preMonth);
  const postHtp = inMonth(htpTests, postMonth);
  return {
    sct: {
      preCount: preSct.length,
      postCount: postSct.length,
      domains: SCT_DOMAINS.map(([key, label]) => ({
        key, label,
        pre: formatStatusDistribution(statusDistribution(preSct, key)),
        post: formatStatusDistribution(statusDistribution(postSct, key)),
      })),
    },
    htp: {
      preCount: preHtp.length,
      postCount: postHtp.length,
      preAnalyzed: preHtp.filter((record) => record.analysis?.comprehensive).length,
      postAnalyzed: postHtp.filter((record) => record.analysis?.comprehensive).length,
    },
  };
}

export function buildParticipationResult({ students, emotionData, preMonth, postMonth, getMonthFromDate }) {
  const preKeys = new Set(emotionData.filter((record) => getMonthFromDate(record.date) === preMonth).map((record) => canonicalStudentKey(record, students)));
  const postKeys = new Set(emotionData.filter((record) => getMonthFromDate(record.date) === postMonth).map((record) => canonicalStudentKey(record, students)));
  const rosterKeys = students.map((student) => canonicalStudentKey(student, students));
  const preFlags = rosterKeys.map((key) => preKeys.has(key));
  const postFlags = rosterKeys.map((key) => postKeys.has(key));
  const test = exactMcNemar(preFlags, postFlags);
  const preRate = students.length ? (preFlags.filter(Boolean).length / students.length) * 100 : 0;
  const postRate = students.length ? (postFlags.filter(Boolean).length / students.length) * 100 : 0;
  return {
    key: 'participation', label: '감정 기록 참여율', family: 'process', n: students.length,
    preMean: preRate, postMean: postRate, diffMean: postRate - preRate,
    rawP: test.p, adjustedP: test.p, p: test.p, significant: test.p < 0.05,
    // 불일치쌍 수에 따라 정확 이항 / 연속성 보정 카이제곱이 갈린다(exactMcNemar 참고).
    testName: test.testName, testTier: test.exact ? 'exact' : 'normalApprox',
    discordant: test.discordant, insufficient: students.length < 3,
  };
}
