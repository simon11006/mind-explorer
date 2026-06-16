import { describe, it, expect } from 'vitest';
import {
  progressDocId,
  buildProgressPayload,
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
