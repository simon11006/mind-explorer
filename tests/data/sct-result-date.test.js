import { describe, it, expect } from 'vitest';
import { resolveSctExamDateString } from '../../src/data/sct-result-date.js';

describe('resolveSctExamDateString', () => {
  it('formats an ISO date string', () => {
    expect(resolveSctExamDateString('2026-06-25T10:00:00.000Z')).toBe('2026년 6월 25일');
  });

  it('formats a YYYY-MM-DD date string', () => {
    expect(resolveSctExamDateString('2026-01-05')).toBe('2026년 1월 5일');
  });

  it('falls back to "now" when testDate is invalid', () => {
    const now = new Date('2026-03-10T00:00:00');
    expect(resolveSctExamDateString('not-a-date', now)).toBe('2026년 3월 10일');
  });

  it('falls back to "now" when testDate is missing', () => {
    const now = new Date('2026-12-31T00:00:00');
    expect(resolveSctExamDateString(null, now)).toBe('2026년 12월 31일');
    expect(resolveSctExamDateString(undefined, now)).toBe('2026년 12월 31일');
  });

  it('parses a date string containing "Z" as ISO', () => {
    expect(resolveSctExamDateString('2026-07-04T00:00:00Z')).toBe('2026년 7월 4일');
  });
});
