import { describe, it, expect } from 'vitest';
import { computeSemesterComparison, computeBig5Comparison, computeDrawingQualitative, availableMonths, studentKeyOf, BIG5_DIMENSIONS, monthsInRange, splitMonthsHalf } from '../../src/ui/semester-compare.js';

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

describe('monthsInRange / splitMonthsHalf — 다중 월 범위', () => {
  it('포함 범위의 월 배열(연도 넘김)', () => {
    expect(monthsInRange('2026-03', '2026-06')).toEqual(['2026-03', '2026-04', '2026-05', '2026-06']);
    expect(monthsInRange('2025-11', '2026-02')).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
  });
  it('단일 월 / 역순 / 잘못된 입력', () => {
    expect(monthsInRange('2026-05', '2026-05')).toEqual(['2026-05']);
    expect(monthsInRange('2026-06', '2026-03')).toEqual([]);
    expect(monthsInRange('', '2026-03')).toEqual([]);
  });
  it('짝수 분할: 전반/후반', () => {
    expect(splitMonthsHalf(['2026-03', '2026-04', '2026-11', '2026-12'])).toEqual({
      t1: ['2026-03', '2026-04'], t2: ['2026-11', '2026-12'],
    });
  });
  it('홀수 분할: 가운데 달 제외(경계 모호 방지)', () => {
    const r = splitMonthsHalf(['2026-03', '2026-04', '2026-05', '2026-11', '2026-12']);
    expect(r.t1).toEqual(['2026-03', '2026-04']);
    expect(r.t2).toEqual(['2026-11', '2026-12']);
  });
});

describe('availableMonths — 데이터에 존재하는 월(정렬·중복제거)', () => {
  it('emotions + tests의 월을 합쳐 정렬', () => {
    const months = availableMonths({
      emotions: [
        { date: '2026-05-01', intensity: 3 },
        { date: '2026-03-10', intensity: 3 },
        { date: '2026-05-20', intensity: 3 },
      ],
      tests: {
        personality: [{ timestamp: '2026-11-02T09:00:00Z', scores: {} }],
        pitr: [{ student: { school: 'S' }, date: '2026-03-01' }],
      },
    });
    expect(months).toEqual(['2026-03', '2026-05', '2026-11']);
  });
});

describe('computeSemesterComparison — 다중 월 범위(t1Months/t2Months)', () => {
  const emotions = [
    // 학기초(3~4월): 1번 학생 3,5 (평균4)
    { grade: 3, class: 1, number: 1, name: '김하나', date: '2026-03-05', intensity: 3 },
    { grade: 3, class: 1, number: 1, name: '김하나', date: '2026-04-20', intensity: 5 },
    // 학기말(11~12월): 1번 학생 2 (하락)
    { grade: 3, class: 1, number: 1, name: '김하나', date: '2026-12-01', intensity: 2 },
  ];
  it('전반 평균 vs 후반 평균으로 비교(중간 달 무시)', () => {
    const r = computeSemesterComparison({
      t1Months: ['2026-03', '2026-04'], t2Months: ['2026-11', '2026-12'],
      emotions, tests: {},
    });
    const one = r.emotion.students.find((s) => s.key === '3-1-1');
    expect(one.t1.mean).toBeCloseTo(4);   // (3+5)/2
    expect(one.t2.mean).toBeCloseTo(2);
    expect(one.direction).toBe('worsened');
    expect(r.t1Label).toBe('2026-03 ~ 2026-04');
    expect(r.t2Label).toBe('2026-11 ~ 2026-12');
  });
  it('단일 월 입력은 그대로 동작(하위호환)', () => {
    const r = computeSemesterComparison({ t1Month: '2026-03', t2Month: '2026-12', emotions, tests: {} });
    expect(r.t1Label).toBe('2026-03');
    expect(r.t1Month).toBe('2026-03');
    expect(r.t2Month).toBe('2026-12');
  });
  it('startMonth/endMonth 범위만 주면 전반/후반 자동 분할', () => {
    const r = computeSemesterComparison({ startMonth: '2026-03', endMonth: '2026-12', emotions, tests: {} });
    // 3~12월(10개월) → 전반 3~7, 후반 8~12
    expect(r.t1Months).toEqual(['2026-03', '2026-04', '2026-05', '2026-06', '2026-07']);
    expect(r.t2Months).toEqual(['2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
    const one = r.emotion.students.find((s) => s.key === '3-1-1');
    expect(one.t1.mean).toBeCloseTo(4); // 3,4월 평균 (3+5)/2
    expect(one.t2.mean).toBeCloseTo(2); // 12월 2
  });
});

describe('computeDrawingQualitative — PITR/KFD 관심도 before/after', () => {
  const mk = (num, name, date, level) => ({
    student: { grade: 3, class: 1, number: num, name },
    date, createdAt: date + 'T09:00:00Z',
    analysis: level ? { level, summary: `${name} 해석` } : null,
  });
  // 1번: 높음(3월) → 낮음(12월) = 완화 / 2번: 보통(3월) → 높음(11월) = 심화
  // 3번: 12월만 있음 = 비교 안 됨(제외) / 4번: 양쪽 있으나 분석 없음 = 판정불가
  const pitr = [
    mk(1, '하나', '2026-03-04', '높음'),
    mk(1, '하나', '2026-12-04', '낮음'),
    mk(2, '둘', '2026-03-06', '보통'),
    mk(2, '둘', '2026-11-06', '높음'),
    mk(3, '셋', '2026-12-09', '보통'),
    mk(4, '넷', '2026-03-02', null),
    mk(4, '넷', '2026-12-02', null),
  ];

  const r = computeDrawingQualitative({
    t1Months: ['2026-03', '2026-04'], t2Months: ['2026-11', '2026-12'], pitr, kfd: [],
  });

  it('완화/심화 방향 판정', () => {
    const byKey = Object.fromEntries(r.pitr.students.map((s) => [s.key, s.direction]));
    expect(byKey['3-1-1']).toBe('improved');  // 높음→낮음
    expect(byKey['3-1-2']).toBe('worsened');  // 보통→높음
    expect(byKey['3-1-4']).toBe(null);        // 분석 없음
    expect(byKey['3-1-3']).toBeUndefined();   // 한쪽만 → 비교 제외
  });
  it('카운트 집계', () => {
    expect(r.pitr.counts).toEqual({ improved: 1, maintained: 0, worsened: 1, insufficient: 1 });
  });
  it('학기말 최신 검사의 관심도/이름을 사용', () => {
    const two = r.pitr.students.find((s) => s.key === '3-1-2');
    expect(two.t2.level).toBe('높음');
    expect(two.name).toBe('둘');
  });
  it('kfd가 비면 빈 students', () => {
    expect(r.kfd.students).toEqual([]);
  });
  it('computeSemesterComparison 결과에 drawing 포함', () => {
    const full = computeSemesterComparison({
      t1Months: ['2026-03', '2026-04'], t2Months: ['2026-11', '2026-12'],
      emotions: [], tests: { pitr, kfd: [] },
    });
    expect(full.drawing.pitr.counts.improved).toBe(1);
  });
});

describe('computeBig5Comparison — 성격(Big5) 영역별 변화량 (방향 판정 없음)', () => {
  // 같은 학생 1명이 T1/T2에 각각 성격검사 1회씩 (timestamp로 기간 배정)
  const personality = [
    {
      grade: 3, class: 1, studentNumber: 1, name: '김하나',
      timestamp: '2026-03-04T09:00:00.000Z',
      scores: { extraversion: 3, agreeableness: 4, conscientiousness: 2, neuroticism: 5, openness: 3 },
    },
    {
      grade: 3, class: 1, studentNumber: 2, name: '이둘',
      timestamp: '2026-03-06T09:00:00.000Z',
      scores: { extraversion: 5, agreeableness: 2, conscientiousness: 4, neuroticism: 3, openness: 1 },
    },
    // T2(2026-12): 1번만 재실시
    {
      grade: 3, class: 1, studentNumber: 1, name: '김하나',
      timestamp: '2026-12-04T09:00:00.000Z',
      scores: { extraversion: 4, agreeableness: 4, conscientiousness: 4, neuroticism: 2, openness: 3 },
    },
    // 범위 밖(무시)
    {
      grade: 3, class: 1, studentNumber: 3, name: '박셋',
      timestamp: '2026-07-01T09:00:00.000Z',
      scores: { extraversion: 1, agreeableness: 1, conscientiousness: 1, neuroticism: 1, openness: 1 },
    },
  ];

  const b = computeBig5Comparison({ t1Month: '2026-03', t2Month: '2026-12', personality });

  it('5개 영역을 고정 순서로 산출', () => {
    expect(b.dimensions.map((d) => d.key)).toEqual(BIG5_DIMENSIONS.map((d) => d.key));
  });
  it('기간별 실시 인원수', () => {
    expect(b.t1Count).toBe(2);
    expect(b.t2Count).toBe(1);
  });
  it('영역별 학급 평균 변화량 (외향성: T1 (3+5)/2=4 → T2 4 → delta 0)', () => {
    const ext = b.dimensions.find((d) => d.key === 'extraversion');
    expect(ext.t1.mean).toBeCloseTo(4);
    expect(ext.t2.mean).toBeCloseTo(4);
    expect(ext.delta).toBeCloseTo(0);
  });
  it('성실성: T1 (2+4)/2=3 → T2 4 → delta +1', () => {
    const con = b.dimensions.find((d) => d.key === 'conscientiousness');
    expect(con.t1.mean).toBeCloseTo(3);
    expect(con.t2.mean).toBeCloseTo(4);
    expect(con.delta).toBeCloseTo(1);
  });
  it('한쪽 기간에 데이터가 없으면 delta는 null(억지 추정 없음)', () => {
    const none = computeBig5Comparison({ t1Month: '2026-03', t2Month: '2026-05', personality });
    expect(none.dimensions[0].t2.mean).toBe(null);
    expect(none.dimensions[0].delta).toBe(null);
  });
  it('computeSemesterComparison 결과에 big5가 포함된다', () => {
    const full = computeSemesterComparison({
      t1Month: '2026-03', t2Month: '2026-12', emotions: [], tests: { personality },
    });
    expect(full.big5).toBeDefined();
    expect(full.big5.dimensions).toHaveLength(5);
    expect(full.big5.t1Count).toBe(2);
  });
});
