import { describe, it, expect } from 'vitest';
import {
  summarizeScores,
  compareStudentScores,
  compareClass,
  riskDistribution,
  riskDistributionShift,
} from '../../src/data/compare.js';

describe('summarizeScores — 점수 요약(개수·평균)', () => {
  it('평균과 개수', () => {
    expect(summarizeScores([7, 9])).toEqual({ count: 2, mean: 8 });
  });
  it('빈 배열 → mean null', () => {
    expect(summarizeScores([])).toEqual({ count: 0, mean: null });
  });
  it('숫자가 아닌 값은 제외', () => {
    expect(summarizeScores([5, null, undefined, '7', 7])).toEqual({ count: 2, mean: 6 });
  });
});

describe('compareStudentScores — 학생 개인 학기초(T1)→학기말(T2) 변화', () => {
  it('상승 → improved, delta = T2평균 - T1평균', () => {
    const r = compareStudentScores([4, 6], [8, 8]); // 5 → 8
    expect(r.t1.mean).toBe(5);
    expect(r.t2.mean).toBe(8);
    expect(r.delta).toBe(3);
    expect(r.direction).toBe('improved');
  });
  it('하락 → worsened', () => {
    expect(compareStudentScores([8], [5]).direction).toBe('worsened');
  });
  it('동일 → maintained', () => {
    expect(compareStudentScores([6], [6]).direction).toBe('maintained');
  });
  it('threshold 옵션: |delta| <= threshold 는 maintained', () => {
    expect(compareStudentScores([6], [6.4], { threshold: 0.5 }).direction).toBe('maintained');
    expect(compareStudentScores([6], [6.6], { threshold: 0.5 }).direction).toBe('improved');
  });
  it('한쪽 데이터 없음 → delta/direction null (비교 불가를 정직하게)', () => {
    const r = compareStudentScores([], [7]);
    expect(r.delta).toBeNull();
    expect(r.direction).toBeNull();
  });
});

describe('compareClass — 학급 전체 비교(보고서용 집계)', () => {
  const pairs = [
    { key: '1번', t1: [4], t2: [8] },   // improved (+4)
    { key: '2번', t1: [6], t2: [6] },   // maintained
    { key: '3번', t1: [8], t2: [5] },   // worsened (-3)
    { key: '4번', t1: [], t2: [7] },    // insufficient
  ];
  const r = compareClass(pairs);

  it('학생별 결과가 key와 함께 나온다', () => {
    expect(r.students.map(s => [s.key, s.direction])).toEqual([
      ['1번', 'improved'], ['2번', 'maintained'], ['3번', 'worsened'], ['4번', null],
    ]);
  });
  it('개선/유지/악화/비교불가 카운트', () => {
    expect(r.counts).toEqual({ improved: 1, maintained: 1, worsened: 1, insufficient: 1 });
  });
  it('비율은 비교 가능한 학생(3명) 기준', () => {
    expect(r.ratios.improved).toBeCloseTo(1 / 3);
    expect(r.ratios.worsened).toBeCloseTo(1 / 3);
  });
  it('학급 평균: T1=(4+6+8)/3=6, T2=(8+6+5)/3≈6.33 (비교 가능 학생만), delta≈+0.33', () => {
    expect(r.classT1Mean).toBe(6);
    expect(r.classT2Mean).toBeCloseTo(19 / 3);
    expect(r.classDelta).toBeCloseTo(1 / 3);
  });
  it('전원 비교불가 → 학급 평균 null', () => {
    const empty = compareClass([{ key: 'a', t1: [], t2: [] }]);
    expect(empty.classT1Mean).toBeNull();
    expect(empty.classDelta).toBeNull();
  });
});

describe('riskDistribution — 위험도 단계 분포 (src/lib/risk-level.js 기준)', () => {
  it('점수 → 단계별 카운트 (9-10 excellent / 7-8 good / 5-6 normal / 3-4 attention / 1-2 danger)', () => {
    expect(riskDistribution([10, 9, 7, 5, 3, 1])).toEqual({
      excellent: 2, good: 1, normal: 1, attention: 1, danger: 1,
    });
  });
  it('범위 밖 점수는 normal로 (기존 getRiskLevelFromScore 폴백 동작)', () => {
    expect(riskDistribution([0]).normal).toBe(1);
  });
});

describe('riskDistributionShift — 분포 이동 (예: 관심필요 5명→2명)', () => {
  it('T1/T2 분포와 단계별 증감', () => {
    const r = riskDistributionShift([3, 3, 7], [7, 7, 9]); // attention2,good1 → good2,excellent1
    expect(r.t1.attention).toBe(2);
    expect(r.t2.attention).toBe(0);
    expect(r.change.attention).toBe(-2);
    expect(r.change.good).toBe(1);
    expect(r.change.excellent).toBe(1);
  });
});
