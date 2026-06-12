/*
 * 학기초(T1)/학기말(T2) 비교 — 보고서용 기술통계 코어 (순수 함수).
 *
 * 설계 근거: specs/2026-06-11-test-extensibility-and-cleanup-design.md §2-3.
 * "얼마나 변했는지"를 보고서에 쓸 수 있는 수치로 산출한다:
 *   - 학생 개인: T1/T2 평균, 변화량(delta), 방향(improved/maintained/worsened)
 *   - 학급 전체: 평균 변화, 개선/유지/악화 학생 수·비율, 위험도 단계 분포 이동
 * 점수 척도는 위험도 1~10(높을수록 건강) 가정 — risk-level.js와 동일 기준.
 * 데이터가 부족한 학생은 null로 정직하게 표시(억지 추정 없음).
 */
import { getRiskLevelFromScore, RiskLevels } from '../lib/risk-level.js';

export function summarizeScores(scores) {
  const nums = (scores || []).filter((s) => typeof s === 'number' && !Number.isNaN(s));
  if (nums.length === 0) return { count: 0, mean: null };
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  return { count: nums.length, mean };
}

export function compareStudentScores(t1Scores, t2Scores, options = {}) {
  const threshold = options.threshold || 0;
  const t1 = summarizeScores(t1Scores);
  const t2 = summarizeScores(t2Scores);
  if (t1.mean === null || t2.mean === null) {
    return { t1, t2, delta: null, direction: null };
  }
  const delta = t2.mean - t1.mean;
  let direction = 'maintained';
  if (delta > threshold) direction = 'improved';
  else if (delta < -threshold) direction = 'worsened';
  return { t1, t2, delta, direction };
}

export function compareClass(pairs, options = {}) {
  const students = (pairs || []).map((p) => ({
    key: p.key,
    ...compareStudentScores(p.t1, p.t2, options),
  }));

  const counts = { improved: 0, maintained: 0, worsened: 0, insufficient: 0 };
  for (const s of students) {
    if (s.direction === null) counts.insufficient += 1;
    else counts[s.direction] += 1;
  }

  const comparable = students.filter((s) => s.direction !== null);
  const ratios = {};
  for (const k of ['improved', 'maintained', 'worsened']) {
    ratios[k] = comparable.length > 0 ? counts[k] / comparable.length : null;
  }

  // 학급 평균: 비교 가능한 학생들의 개인 평균을 평균
  const classT1 = summarizeScores(comparable.map((s) => s.t1.mean));
  const classT2 = summarizeScores(comparable.map((s) => s.t2.mean));
  const classDelta =
    classT1.mean !== null && classT2.mean !== null ? classT2.mean - classT1.mean : null;

  return {
    students,
    counts,
    ratios,
    comparableCount: comparable.length,
    classT1Mean: classT1.mean,
    classT2Mean: classT2.mean,
    classDelta,
  };
}

export function riskDistribution(scores) {
  const dist = {};
  for (const level of Object.keys(RiskLevels)) dist[level] = 0;
  for (const s of scores || []) {
    if (typeof s !== 'number' || Number.isNaN(s)) continue;
    dist[getRiskLevelFromScore(s)] += 1;
  }
  return dist;
}

export function riskDistributionShift(t1Scores, t2Scores) {
  const t1 = riskDistribution(t1Scores);
  const t2 = riskDistribution(t2Scores);
  const change = {};
  for (const level of Object.keys(RiskLevels)) change[level] = t2[level] - t1[level];
  return { t1, t2, change };
}
