import { describe, expect, it } from 'vitest';
import { recentEmotionDiaryEntries } from '../../src/data/emotion-diary.js';

describe('recentEmotionDiaryEntries', () => {
  it('sorts newest first without mutating the original list', () => {
    const emotions = [
      { emotion: 'sad', date: '2026-03-01' },
      { emotion: 'happy', date: '2026-03-03' },
      { emotion: 'calm', date: '2026-03-02' },
    ];

    const result = recentEmotionDiaryEntries(emotions);

    expect(result.map((item) => item.emotion)).toEqual(['happy', 'calm', 'sad']);
    expect(emotions.map((item) => item.emotion)).toEqual(['sad', 'happy', 'calm']);
  });

  it('limits the number of diary entries', () => {
    const emotions = Array.from({ length: 35 }, (_, index) => {
      const date = new Date(Date.UTC(2026, 0, index + 1));
      return {
        emotion: `emotion-${index}`,
        date: date.toISOString().slice(0, 10),
      };
    });

    const result = recentEmotionDiaryEntries(emotions, 30);

    expect(result).toHaveLength(30);
    expect(result[0].emotion).toBe('emotion-34');
  });
});
