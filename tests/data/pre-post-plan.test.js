import { describe, it, expect } from 'vitest';
import { resolveMeasurementPair, buildMeasurementPlan, pairedTestRecords } from '../../src/data/pre-post-plan.js';

const range = { preMonth: '2026-03', postMonth: '2026-11' };
const entries = (month, keys) => keys.map((key) => ({ key, month }));
const getMonthFromDate = (date) => String(date || '').slice(0, 7);

describe('resolveMeasurementPair', () => {
  it('지정한 달에 자료가 있으면 그 달을 그대로 쓴다', () => {
    const pair = resolveMeasurementPair([
      ...entries('2026-03', ['a', 'b', 'c']), ...entries('2026-04', ['a', 'b', 'c', 'd']),
      ...entries('2026-11', ['a', 'b', 'c', 'd']),
    ], range);
    expect(pair).toMatchObject({ preMonth: '2026-03', postMonth: '2026-11' });
    expect([...pair.keys]).toEqual(['a', 'b', 'c']);
  });

  it('없으면 사전은 이후로, 사후는 이전으로 가장 가까운 달을 쓴다', () => {
    const keys = ['a', 'b', 'c'];
    const pair = resolveMeasurementPair([
      ...entries('2026-02', keys), ...entries('2026-04', keys), ...entries('2026-06', keys),
      ...entries('2026-09', keys), ...entries('2026-12', keys),
    ], range);
    expect(pair).toMatchObject({ preMonth: '2026-04', postMonth: '2026-09' });
  });

  it('한두 명만 검사한 달 때문에 학급 대부분이 빠지지 않게 3명 이상 비교되는 달을 먼저 고른다', () => {
    const pair = resolveMeasurementPair([
      ...entries('2026-03', ['a']), ...entries('2026-04', ['a', 'b', 'c']), ...entries('2026-11', ['a', 'b', 'c']),
    ], range);
    expect(pair.preMonth).toBe('2026-04');
    expect(pair.keys.size).toBe(3);
  });

  it('3명 이상인 달이 없으면 한 명이라도 비교되는 가장 가까운 달을 쓴다', () => {
    const pair = resolveMeasurementPair([
      ...entries('2026-03', ['x']), ...entries('2026-05', ['a']), ...entries('2026-10', ['a']),
    ], range);
    expect(pair).toMatchObject({ preMonth: '2026-05', postMonth: '2026-10' });
  });

  it('같은 학생이 없거나 한 달에만 자료가 있으면 비교하지 않는다', () => {
    expect(resolveMeasurementPair([...entries('2026-03', ['a']), ...entries('2026-11', ['b'])], range)).toBeNull();
    expect(resolveMeasurementPair(entries('2026-05', ['a', 'b', 'c']), range)).toBeNull();
    expect(resolveMeasurementPair([], range)).toBeNull();
  });

  it('relationship처럼 최소 인원을 정하면 그보다 적을 때 비교하지 않는다', () => {
    const one = [...entries('2026-03', ['a']), ...entries('2026-11', ['a'])];
    expect(resolveMeasurementPair(one, { ...range, minStudents: 2 })).toBeNull();
  });
});

describe('buildMeasurementPlan', () => {
  const who = (number) => ({ grade: 4, class: 2, studentNumber: number });
  const test = (number, date, extra = {}) => ({ ...who(number), date, ...extra });
  const emotion = (number, month, count = 2) => Array.from({ length: count }, (_, i) => (
    { ...who(number), date: `${month}-0${i + 1}`, emotion: '기뻐' }));
  const base = {
    emotionData: [], personalityTests: [], relationshipData: [], sctTests: [], htpTests: [],
    students: [], getMonthFromDate, ...range,
  };
  const get = (plan, id) => plan.find((item) => item.id === id);

  it('자료마다 실제 비교 월을 따로 정한다', () => {
    const plan = buildMeasurementPlan({
      ...base,
      emotionData: [1, 2, 3].flatMap((n) => [...emotion(n, '2026-03'), ...emotion(n, '2026-10')]),
      sctTests: [1, 2, 3].flatMap((n) => [test(n, '2026-05-01'), test(n, '2026-09-01')]),
      htpTests: [test(1, '2026-05-01')],
    });
    expect(get(plan, 'emotion')).toMatchObject({ preMonth: '2026-03', postMonth: '2026-10', comparable: true });
    expect(get(plan, 'sct')).toMatchObject({ preMonth: '2026-05', postMonth: '2026-09', comparable: true });
    expect(get(plan, 'htp')).toMatchObject({ preMonth: null, postMonth: null, comparable: false });
  });

  it('감정 기록은 두 달 모두 2건 이상 남긴 학생만, 성격검사는 점수가 있는 학생만 센다', () => {
    const scores = { extraversion: 3 };
    const plan = buildMeasurementPlan({
      ...base,
      emotionData: [...emotion(1, '2026-03', 1), ...emotion(1, '2026-11'), ...emotion(2, '2026-03'), ...emotion(2, '2026-11')],
      personalityTests: [
        test(1, '2026-03-01', { scores }), test(1, '2026-11-01', { scores: {} }),
        test(2, '2026-03-01', { scores }), test(2, '2026-11-01', { scores }),
      ],
    });
    expect([...get(plan, 'emotion').keys]).toEqual(['4-2-2']);
    expect([...get(plan, 'personality').keys]).toEqual(['4-2-2']);
  });

  it('비교할 학생이 없어도 두 달의 자료가 있으면 학급 전체 분석용 월은 알려준다', () => {
    const plan = buildMeasurementPlan({
      ...base, sctTests: [test(1, '2026-04-01'), test(2, '2026-08-01')],
    });
    expect(get(plan, 'sct')).toMatchObject({ preMonth: '2026-04', postMonth: '2026-08', comparable: false });
  });
});

describe('pairedTestRecords', () => {
  it('비교 학생의 두 달 기록만, 학생마다 그 달의 마지막 기록 하나씩 남긴다', () => {
    const rec = (id, studentNumber, date) => ({ id, grade: 4, class: 2, studentNumber, date });
    const records = [
      rec('old', 1, '2026-03-01'), rec('latest', 1, '2026-03-20'), rec('post', 1, '2026-11-01'),
      rec('middle', 1, '2026-07-01'), rec('other', 2, '2026-03-01'),
    ];
    const item = { preMonth: '2026-03', postMonth: '2026-11', keys: new Set(['4-2-1']) };
    expect(pairedTestRecords(records, item, [], getMonthFromDate).map((r) => r.id)).toEqual(['latest', 'post']);
  });
});
