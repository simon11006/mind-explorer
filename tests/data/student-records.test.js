import { describe, expect, it } from 'vitest';
import { summarizeStudentRecords } from '../../src/data/student-records.js';

describe('summarizeStudentRecords', () => {
  it('감정 기록 수와 최신 감정을 계산한다', () => {
    const summary = summarizeStudentRecords({
      emotions: [
        { emotion: '행복해', intensity: 3, date: '2026-03-01' },
        { emotion: '걱정돼', intensity: 2, date: '2026-03-03' },
      ],
    });
    expect(summary.emotionCount).toBe(2);
    expect(summary.latestEmotion).toEqual({ name: '걱정돼', intensity: 2, date: '2026-03-03' });
  });

  it('검사별 개수와 최신 날짜를 고정 순서로 요약한다', () => {
    const summary = summarizeStudentRecords({
      tests: {
        sct: [{ date: '2026-03-02' }, { date: '2026-03-05' }],
        personality: [{ createdAt: '2026-04-01T09:00:00.000Z' }],
      },
    });
    expect(summary.totalTests).toBe(3);
    expect(summary.tests.map((t) => t.id)).toEqual(['sct', 'htp', 'pitr', 'personality', 'relationship', 'worry']);
    expect(summary.tests.find((t) => t.id === 'sct')).toMatchObject({ count: 2, latestDate: '2026-03-05' });
    expect(summary.tests.find((t) => t.id === 'personality')).toMatchObject({ count: 1, latestDate: '2026-04-01T09:00:00.000Z' });
  });

  it('감정 학습 완료 단계 중 최고 단계를 계산한다', () => {
    const summary = summarizeStudentRecords({
      learningProgress: [{ level: 1 }, { level: '3' }, { level: 2 }],
    });
    expect(summary.learning).toEqual({ completedLevels: 3, bestLevel: 3 });
  });

  it('빈 입력은 안전한 기본값', () => {
    const summary = summarizeStudentRecords();
    expect(summary.emotionCount).toBe(0);
    expect(summary.latestEmotion).toBeNull();
    expect(summary.totalTests).toBe(0);
    expect(summary.learning.bestLevel).toBeNull();
  });
});
