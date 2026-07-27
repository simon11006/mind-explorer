import { describe, it, expect } from 'vitest';
import {
  progressDocId,
  buildProgressPayload,
  summarizeClassProgressWithRoster,
  summarizeClassProgress,
  bestCompletedLevel,
} from '../../src/data/emotion-learning-progress.js';

describe('progressDocId', () => {
  it('학생키 + _L단계, 특수문자 제거', () => {
    expect(progressDocId('가람초', '3', '2반', 5, 3)).toBe('가람초_3_2반_5_L3');
    expect(progressDocId('A B', 1, 1, 7, 2)).toBe('AB_1_1_7_L2');
  });
});

describe('buildProgressPayload', () => {
  it('통과 기록 payload 생성(passed:true 고정)', () => {
    const p = buildProgressPayload({
      school: '가람초', grade: 3, class: '2반', number: 5, name: '홍길동',
      level: 3, quizTotal: 5, quizCorrect: 4, now: '2026-06-16T00:00:00.000Z',
    });
    expect(p).toMatchObject({
      school: '가람초', grade: 3, class: '2반',
      studentNumber: 5, studentName: '홍길동',
      level: 3, quizTotal: 5, quizCorrect: 4, passed: true,
      completedAt: '2026-06-16T00:00:00.000Z', updatedAt: '2026-06-16T00:00:00.000Z',
    });
  });
});

describe('summarizeClassProgress', () => {
  const docs = [
    { studentNumber: 1, studentName: '가', level: 3 },
    { studentNumber: 2, studentName: '나', level: 3 },
    { studentNumber: 3, studentName: '다', level: 2 },
  ];
  it('해당 단계 완료자 수와 이름', () => {
    const s = summarizeClassProgress(docs, 3);
    expect(s.completed).toBe(2);
    expect(s.names).toEqual(['가', '나']);
  });
  it('완료자 없으면 0/빈배열', () => {
    expect(summarizeClassProgress(docs, 5)).toEqual({ completed: 0, names: [] });
  });
});

describe('bestCompletedLevel', () => {
  it('passed 최고 단계와 그 점수', () => {
    const docs = [
      { level: 2, quizCorrect: 5, quizTotal: 5 },
      { level: 4, quizCorrect: 4, quizTotal: 5 },
      { level: 3, quizCorrect: 5, quizTotal: 5 },
    ];
    expect(bestCompletedLevel(docs)).toEqual({ level: 4, quizCorrect: 4, quizTotal: 5 });
  });
  it('기록 없으면 null', () => {
    expect(bestCompletedLevel([])).toBe(null);
  });
});

// 교사가 다음 단계를 열기 전에 "누가 아직 못 마쳤는지" 확인하려면 완료자보다 미완료자가
// 필요하다(2026-07-27 요청). 순차 학습이라 미완료 학생은 다음 단계로 못 넘어간다.
describe('summarizeClassProgressWithRoster', () => {
  const roster = [
    { number: 1, name: '권율' },
    { number: 2, name: '지우' },
    { number: 3, name: '하진' },
  ];

  it('명단과 대조해 완료·미완료를 나눈다', () => {
    const result = summarizeClassProgressWithRoster(roster, [{ studentNumber: '1', level: 1 }], 1);
    expect(result.total).toBe(3);
    expect(result.completed).toBe(1);
    expect(result.pendingCount).toBe(2);
    expect(result.pendingStudents.map((s) => s.name)).toEqual(['지우', '하진']);
    expect(result.allDone).toBe(false);
  });

  it('상위 단계를 통과한 학생은 하위 단계도 마친 것으로 센다', () => {
    const result = summarizeClassProgressWithRoster(roster, [
      { studentNumber: '1', level: 1 },
      { studentNumber: '2', level: 3 },
    ], 1);
    expect(result.completed).toBe(2);
    expect(result.pendingStudents.map((s) => s.name)).toEqual(['하진']);
  });

  it('모두 마치면 allDone이 참이 된다', () => {
    const docs = roster.map((s) => ({ studentNumber: String(s.number), level: 2 }));
    const result = summarizeClassProgressWithRoster(roster, docs, 2);
    expect(result.allDone).toBe(true);
    expect(result.pendingCount).toBe(0);
  });

  it('번호 순으로 정렬하고 빈 입력도 안전하게 다룬다', () => {
    const shuffled = [{ number: 3, name: '하진' }, { number: 1, name: '권율' }];
    expect(summarizeClassProgressWithRoster(shuffled, [], 1).pendingStudents.map((s) => s.name))
      .toEqual(['권율', '하진']);
    expect(summarizeClassProgressWithRoster(null, null, 1).total).toBe(0);
    expect(summarizeClassProgressWithRoster([], [], 1).allDone).toBe(false);
  });
});
