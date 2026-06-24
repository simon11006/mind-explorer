import { describe, it, expect } from 'vitest';
import { computeMonthGrid, mapEmotionsByDate } from '../../src/data/emotion-calendar-month.js';

describe('computeMonthGrid', () => {
  it('computes starting weekday and month length for June 2026 (starts Monday, 30 days)', () => {
    const result = computeMonthGrid(new Date(2026, 5, 15));
    expect(result.currentYear).toBe(2026);
    expect(result.currentMonth).toBe(5);
    expect(result.startingDay).toBe(1); // 2026-06-01 is a Monday
    expect(result.monthLength).toBe(30);
  });

  it('computes February in a leap year correctly', () => {
    const result = computeMonthGrid(new Date(2028, 1, 10)); // 2028 is a leap year
    expect(result.monthLength).toBe(29);
  });

  it('computes February in a non-leap year correctly', () => {
    const result = computeMonthGrid(new Date(2026, 1, 10));
    expect(result.monthLength).toBe(28);
  });
});

describe('mapEmotionsByDate', () => {
  it('keeps only emotions in the given year/month, keyed by day-of-month', () => {
    const emotions = [
      { date: '2026-06-05', emotion: '행복해' },
      { date: '2026-06-20', emotion: '슬퍼' },
      { date: '2026-05-31', emotion: '편안해' }, // 다른 달
      { date: '2025-06-05', emotion: '걱정돼' }, // 다른 해
    ];
    const result = mapEmotionsByDate(emotions, 2026, 5);
    expect(result).toEqual({
      5: { date: '2026-06-05', emotion: '행복해' },
      20: { date: '2026-06-20', emotion: '슬퍼' },
    });
  });

  it('returns an empty object when nothing matches', () => {
    expect(mapEmotionsByDate([], 2026, 5)).toEqual({});
  });

  it('keeps the later emotion when two records land on the same day (last write wins, matches forEach order)', () => {
    const emotions = [
      { date: '2026-06-05', emotion: '행복해' },
      { date: '2026-06-05', emotion: '슬퍼' },
    ];
    const result = mapEmotionsByDate(emotions, 2026, 5);
    expect(result[5].emotion).toBe('슬퍼');
  });
});
