import { describe, it, expect } from 'vitest';
import { computeSemesterComparison, studentKeyOf } from '../../src/ui/semester-compare.js';

describe('studentKeyOf — 검사 문서에서 학생 키 (gtGetStudentKey와 동일 규칙)', () => {
  it('studentId 우선', () => {
    expect(studentKeyOf({ studentId: 'abc' })).toBe('abc');
  });
  it('student 하위객체', () => {
    expect(studentKeyOf({ student: { grade: 3, class: 1, number: 7 } })).toBe('3-1-7');
  });
  it('최상위 grade/class/number(studentNumber 폴백)', () => {
    expect(studentKeyOf({ grade: 3, class: 1, studentNumber: 7 })).toBe('3-1-7');
  });
});

describe('computeSemesterComparison — 감정 intensity 학기초/말 비교 + 검사 실시 현황', () => {
  const emotions = [
    // T1(2026-03): 1번 학생 intensity 2,4 (평균3) / 2번 학생 4
    { grade: 3, class: 1, number: 1, name: '김하나', date: '2026-03-05', intensity: 2 },
    { grade: 3, class: 1, number: 1, name: '김하나', date: '2026-03-20', intensity: 4 },
    { grade: 3, class: 1, number: 2, name: '이둘', date: '2026-03-10', intensity: 4 },
    // T2(2026-12): 1번 5 (개선) / 2번 3 (악화)
    { grade: 3, class: 1, number: 1, name: '김하나', date: '2026-12-01', intensity: 5 },
    { grade: 3, class: 1, number: 2, name: '이둘', date: '2026-12-02', intensity: 3 },
    // 범위 밖(무시)
    { grade: 3, class: 1, number: 1, name: '김하나', date: '2026-07-01', intensity: 1 },
    // intensity 없음 → 기존 규칙대로 3으로 처리
    { grade: 3, class: 1, number: 3, name: '박셋', date: '2026-03-15' },
    { grade: 3, class: 1, number: 3, name: '박셋', date: '2026-12-15', intensity: 5 },
  ];
  const tests = {
    sct: [
      { student: { school: 'S', grade: 3, class: 1, number: 1 }, date: '2026-03-09' },
      { student: { school: 'S', grade: 3, class: 1, number: 1 }, date: '2026-12-09' },
      { student: { school: 'S', grade: 3, class: 1, number: 2 }, date: '2026-12-10' },
    ],
    htp: [],
    personality: [{ school: 'S', timestamp: '2026-03-02T09:00:00.000Z' }],
  };

  const r = computeSemesterComparison({ t1Month: '2026-03', t2Month: '2026-12', emotions, tests });

  it('학급 감정 비교: 학생별 방향(개선/악화/개선)', () => {
    const byKey = Object.fromEntries(r.emotion.students.map(s => [s.key, s.direction]));
    expect(byKey['3-1-1']).toBe('improved');   // 3 → 5
    expect(byKey['3-1-2']).toBe('worsened');   // 4 → 3
    expect(byKey['3-1-3']).toBe('improved');   // (없음→3) → 5
  });
  it('카운트/학급 평균 delta', () => {
    expect(r.emotion.counts).toEqual({ improved: 2, maintained: 0, worsened: 1, insufficient: 0 });
    // T1 평균: (3 + 4 + 3)/3 = 10/3, T2: (5+3+5)/3 = 13/3 → delta = 1
    expect(r.emotion.classDelta).toBeCloseTo(1);
  });
  it('학생 이름이 결과에 포함된다', () => {
    const one = r.emotion.students.find(s => s.key === '3-1-1');
    expect(one.name).toBe('김하나');
  });
  it('검사 실시 현황: 기간별 건수 (sct: T1 1건/T2 2건, personality: T1 1건)', () => {
    expect(r.testCounts.sct).toEqual({ t1: 1, t2: 2 });
    expect(r.testCounts.htp).toEqual({ t1: 0, t2: 0 });
    expect(r.testCounts.personality).toEqual({ t1: 1, t2: 0 });
  });
  it('기간 라벨 보존', () => {
    expect(r.t1Month).toBe('2026-03');
    expect(r.t2Month).toBe('2026-12');
  });
});
