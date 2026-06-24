import { describe, it, expect } from 'vitest';
import {
  formatDateForQuery, getWeekdaysCount, getIntensityLabel,
  computeConsecutiveWeekdayStreak, hasCompletedAllWeekdaysThisMonth,
} from '../../src/data/emotion-history-stats.js';

describe('formatDateForQuery', () => {
  it('formats as YYYY-MM-DD with zero-padding', () => {
    expect(formatDateForQuery(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(formatDateForQuery(new Date(2026, 11, 25))).toBe('2026-12-25');
  });
});

describe('getWeekdaysCount', () => {
  it('counts weekdays in a known month', () => {
    // 2026년 6월: 1일(월)~30일(화), 주말은 6,7 / 13,14 / 20,21 / 27,28 = 8일
    expect(getWeekdaysCount(2026, 5)).toBe(22);
  });
});

describe('getIntensityLabel', () => {
  it('returns Korean fallback labels by intensity when no translator given', () => {
    expect(getIntensityLabel(1, null)).toBe('매우 약함');
    expect(getIntensityLabel(3, null)).toBe('보통');
    expect(getIntensityLabel(5, null)).toBe('매우 강함');
  });

  it('falls back to "보통" for an out-of-range intensity', () => {
    expect(getIntensityLabel(99, null)).toBe('보통');
  });

  it('uses the translator result when it differs from the key', () => {
    const t = (key) => (key.endsWith('strong') ? 'Strong' : key);
    expect(getIntensityLabel(4, t)).toBe('Strong');
  });
});

describe('computeConsecutiveWeekdayStreak', () => {
  it('returns 0 for no emotions', () => {
    expect(computeConsecutiveWeekdayStreak([])).toBe(0);
  });

  it('returns 0 if the only records are on weekends', () => {
    // 2026-06-24(수)을 "오늘"로 고정, 기록은 주말(2026-06-20 토)뿐
    const now = () => new Date('2026-06-24T12:00:00');
    expect(computeConsecutiveWeekdayStreak([{ date: '2026-06-20' }], now)).toBe(0);
  });

  it('counts a single weekday record made today as a streak of 1', () => {
    const now = () => new Date('2026-06-24T12:00:00'); // 수요일
    const streak = computeConsecutiveWeekdayStreak([{ date: '2026-06-24' }], now);
    expect(streak).toBe(1);
  });

  it('counts 3 consecutive weekdays ending today', () => {
    const now = () => new Date('2026-06-24T12:00:00'); // 수요일
    const emotions = [{ date: '2026-06-22' }, { date: '2026-06-23' }, { date: '2026-06-24' }];
    expect(computeConsecutiveWeekdayStreak(emotions, now)).toBe(3);
  });

  it('treats Friday as continuing into Monday (skips the weekend)', () => {
    const now = () => new Date('2026-06-22T12:00:00'); // 월요일
    const emotions = [{ date: '2026-06-19' }, { date: '2026-06-22' }]; // 금, 월
    expect(computeConsecutiveWeekdayStreak(emotions, now)).toBe(2);
  });

  it('breaks the streak when a weekday is missing', () => {
    const now = () => new Date('2026-06-24T12:00:00'); // 수요일
    const emotions = [{ date: '2026-06-22' }, { date: '2026-06-24' }]; // 월, 수 (화 누락)
    expect(computeConsecutiveWeekdayStreak(emotions, now)).toBe(1);
  });
});

describe('hasCompletedAllWeekdaysThisMonth', () => {
  it('returns false when there are no records this month', () => {
    const now = () => new Date('2026-06-24T12:00:00');
    expect(hasCompletedAllWeekdaysThisMonth([], now)).toBe(false);
  });

  it('returns false when some weekdays this month are missing', () => {
    const now = () => new Date('2026-06-02T12:00:00');
    expect(hasCompletedAllWeekdaysThisMonth([{ date: '2026-06-01' }], now)).toBe(false);
  });

  it('returns true when every weekday this month has a record', () => {
    // 2026-06-01(월)뿐인 달의 첫 평일이 오늘이라면, 지금까지의 평일 전부 기록된 셈은 아님 —
    // 실제 동치성 확인을 위해 6월 전체 평일(22일)을 전부 채운 케이스로 검증.
    const now = () => new Date('2026-06-30T12:00:00');
    const weekdayDates = [];
    for (let day = 1; day <= 30; day++) {
      const d = new Date(2026, 5, day);
      if (d.getDay() !== 0 && d.getDay() !== 6) weekdayDates.push(d);
    }
    const emotions = weekdayDates.map((d) => ({ date: `2026-06-${String(d.getDate()).padStart(2, '0')}` }));
    expect(hasCompletedAllWeekdaysThisMonth(emotions, now)).toBe(true);
  });
});
