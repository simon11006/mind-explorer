import { describe, it, expect } from 'vitest';
import { getLoginStatus, formatLastLogin, getLoginTooltip } from '../../src/data/teacher-login-status.js';

const NOW = new Date(2026, 5, 15, 12, 0, 0); // 2026-06-15 12:00:00
const formatDate = (d) => `포맷:${d}`;

describe('getLoginStatus', () => {
  it('returns "never" for missing input', () => {
    expect(getLoginStatus(null)).toBe('never');
  });

  it('returns "today" for a login today', () => {
    expect(getLoginStatus(NOW.toISOString(), NOW)).toBe('today');
  });

  it('returns "recent" for a login within 7 days', () => {
    const fiveDaysAgo = new Date(NOW.getTime() - 5 * 86400000);
    expect(getLoginStatus(fiveDaysAgo.toISOString(), NOW)).toBe('recent');
  });

  it('returns "month" for a login within 30 days', () => {
    const twentyDaysAgo = new Date(NOW.getTime() - 20 * 86400000);
    expect(getLoginStatus(twentyDaysAgo.toISOString(), NOW)).toBe('month');
  });

  it('returns "old" for a login over 30 days ago', () => {
    const fortyDaysAgo = new Date(NOW.getTime() - 40 * 86400000);
    expect(getLoginStatus(fortyDaysAgo.toISOString(), NOW)).toBe('old');
  });

  it('handles a Firestore-Timestamp-like object via toDate()', () => {
    const fiveDaysAgo = new Date(NOW.getTime() - 5 * 86400000);
    const timestampLike = { toDate: () => fiveDaysAgo };
    expect(getLoginStatus(timestampLike, NOW)).toBe('recent');
  });
});

describe('formatLastLogin', () => {
  it('returns a placeholder for missing input', () => {
    expect(formatLastLogin(null, formatDate, NOW)).toBe('로그인 기록 없음');
  });

  it('formats minutes ago within the same hour', () => {
    const tenMinAgo = new Date(NOW.getTime() - 10 * 60000);
    expect(formatLastLogin(tenMinAgo.toISOString(), formatDate, NOW)).toBe('10분 전');
  });

  it('formats "방금 전" for under a minute', () => {
    const justNow = new Date(NOW.getTime() - 30000);
    expect(formatLastLogin(justNow.toISOString(), formatDate, NOW)).toBe('방금 전');
  });

  it('formats hours ago within the same day', () => {
    const threeHoursAgo = new Date(NOW.getTime() - 3 * 3600000);
    expect(formatLastLogin(threeHoursAgo.toISOString(), formatDate, NOW)).toBe('3시간 전');
  });

  it('formats "어제" for exactly 1 day ago', () => {
    const yesterday = new Date(NOW.getTime() - 1 * 86400000);
    expect(formatLastLogin(yesterday.toISOString(), formatDate, NOW)).toBe('어제');
  });

  it('formats days ago up to a week', () => {
    const fourDaysAgo = new Date(NOW.getTime() - 4 * 86400000);
    expect(formatLastLogin(fourDaysAgo.toISOString(), formatDate, NOW)).toBe('4일 전');
  });

  it('formats weeks ago up to a month', () => {
    const twoWeeksAgo = new Date(NOW.getTime() - 14 * 86400000);
    expect(formatLastLogin(twoWeeksAgo.toISOString(), formatDate, NOW)).toBe('2주 전');
  });

  it('formats months ago up to a year', () => {
    const sixtyDaysAgo = new Date(NOW.getTime() - 60 * 86400000);
    expect(formatLastLogin(sixtyDaysAgo.toISOString(), formatDate, NOW)).toBe('2개월 전');
  });

  it('delegates to the injected formatDate beyond a year', () => {
    const overAYearAgo = new Date(NOW.getTime() - 400 * 86400000);
    expect(formatLastLogin(overAYearAgo.toISOString(), formatDate, NOW)).toBe(`포맷:${overAYearAgo.toISOString()}`);
  });
});

describe('getLoginTooltip', () => {
  it('returns the never-logged-in message for missing input', () => {
    expect(getLoginTooltip(null, formatDate, NOW)).toBe('아직 한 번도 로그인하지 않은 계정입니다.');
  });

  it('labels today\'s login', () => {
    expect(getLoginTooltip(NOW.toISOString(), formatDate, NOW)).toContain('오늘 로그인:');
  });

  it('labels a login within the week as recent activity', () => {
    const threeDaysAgo = new Date(NOW.getTime() - 3 * 86400000);
    expect(getLoginTooltip(threeDaysAgo.toISOString(), formatDate, NOW)).toContain('최근 활동:');
  });

  it('labels a login within the month', () => {
    const twentyDaysAgo = new Date(NOW.getTime() - 20 * 86400000);
    expect(getLoginTooltip(twentyDaysAgo.toISOString(), formatDate, NOW)).toContain('이번 달 로그인:');
  });

  it('labels an older login as the last login', () => {
    const fortyDaysAgo = new Date(NOW.getTime() - 40 * 86400000);
    expect(getLoginTooltip(fortyDaysAgo.toISOString(), formatDate, NOW)).toContain('마지막 로그인:');
  });
});
