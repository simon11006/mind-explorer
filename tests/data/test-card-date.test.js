import { describe, it, expect } from 'vitest';
import { resolveTestTimestampDate, resolveTestDisplayDate } from '../../src/data/test-card-date.js';

describe('resolveTestTimestampDate', () => {
  it('uses Firestore Timestamp.toDate() when available', () => {
    const expected = new Date('2026-06-20T00:00:00Z');
    const timestamp = { toDate: () => expected };
    expect(resolveTestTimestampDate(timestamp)).toBe(expected);
  });

  it('passes through a Date instance as-is', () => {
    const d = new Date('2026-06-20T00:00:00Z');
    expect(resolveTestTimestampDate(d)).toBe(d);
  });

  it('parses a string timestamp', () => {
    const result = resolveTestTimestampDate('2026-06-20T00:00:00Z');
    expect(result.toISOString()).toBe('2026-06-20T00:00:00.000Z');
  });

  it('parses a numeric timestamp', () => {
    const ms = Date.UTC(2026, 5, 20);
    const result = resolveTestTimestampDate(ms);
    expect(result.getTime()).toBe(ms);
  });

  it('falls back to now() for null/undefined/unsupported shapes', () => {
    const now = () => new Date('2026-01-01T00:00:00Z');
    expect(resolveTestTimestampDate(null, now)).toEqual(now());
    expect(resolveTestTimestampDate(undefined, now)).toEqual(now());
    expect(resolveTestTimestampDate({}, now)).toEqual(now());
  });

  it('falls back to now() if toDate() throws', () => {
    const now = () => new Date('2026-01-01T00:00:00Z');
    const timestamp = { toDate: () => { throw new Error('boom'); } };
    expect(resolveTestTimestampDate(timestamp, now)).toEqual(now());
  });
});

describe('resolveTestDisplayDate', () => {
  const formatTestDate = (d) => `formatted:${d.toISOString()}`;

  it('prefers a valid date field over the fallback timestamp', () => {
    const result = resolveTestDisplayDate(
      { date: '2026-06-01', fallbackDate: new Date('2026-06-20T00:00:00Z') },
      formatTestDate,
    );
    expect(result).toBe(`formatted:${new Date('2026-06-01').toISOString()}`);
  });

  it('falls back to fallbackDate when date is missing', () => {
    const fallback = new Date('2026-06-20T00:00:00Z');
    const result = resolveTestDisplayDate({ date: undefined, fallbackDate: fallback }, formatTestDate);
    expect(result).toBe(`formatted:${fallback.toISOString()}`);
  });

  it('falls back to fallbackDate when date is an invalid string', () => {
    const fallback = new Date('2026-06-20T00:00:00Z');
    const result = resolveTestDisplayDate({ date: 'not-a-date', fallbackDate: fallback }, formatTestDate);
    expect(result).toBe(`formatted:${fallback.toISOString()}`);
  });

  it('falls back to fallbackDate if formatTestDate throws on the date field', () => {
    const fallback = new Date('2026-06-20T00:00:00Z');
    let calls = 0;
    const flaky = (d) => {
      calls += 1;
      if (calls === 1) throw new Error('boom');
      return `formatted:${d.toISOString()}`;
    };
    const result = resolveTestDisplayDate({ date: '2026-06-01', fallbackDate: fallback }, flaky);
    expect(result).toBe(`formatted:${fallback.toISOString()}`);
  });
});
