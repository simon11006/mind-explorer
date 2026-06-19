import { describe, expect, it } from 'vitest';
import { computeTeacherTodayStats } from '../../src/ui/teacher-today/today-summary.js';

describe('computeTeacherTodayStats', () => {
  it('computes participation, pending students, groups, and attention count', () => {
    const students = [
      { number: 2, name: '나' },
      { number: 1, name: '가' },
      { number: 3, name: '다' },
    ];
    const emotions = [
      { studentNumber: 1, emotion: '걱정돼', intensity: 5 },
      { studentNumber: 3, emotion: '기뻐', intensity: 4 },
    ];

    const result = computeTeacherTodayStats(students, emotions, {
      getEmotionCategory: (emotion) => emotion === '걱정돼' ? 'negative' : 'positive',
    });

    expect(result.totalStudents).toBe(3);
    expect(result.participatedStudents).toBe(2);
    expect(result.participationRate).toBe(67);
    expect(result.notParticipated).toEqual([{ number: 2, name: '나' }]);
    expect(Object.keys(result.emotionGroups).sort()).toEqual(['걱정돼', '기뻐'].sort());
    expect(result.attentionNeeded).toBe(1);
    expect(result.pendingActions).toBe(1);
  });

  it('handles empty classes', () => {
    expect(computeTeacherTodayStats([], [])).toEqual({
      totalStudents: 0,
      participatedStudents: 0,
      participationRate: 0,
      notParticipated: [],
      emotionGroups: {},
      attentionNeeded: 0,
      pendingActions: 0,
    });
  });
});
