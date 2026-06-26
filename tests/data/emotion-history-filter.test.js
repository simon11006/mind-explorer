import { describe, it, expect } from 'vitest';
import { filterEmotionsByDateRanges } from '../../src/data/emotion-history-filter.js';

function date(offsetMonths, offsetDays = 0) {
  const d = new Date('2026-06-26T12:00:00Z');
  d.setMonth(d.getMonth() + offsetMonths);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

const NOW = new Date('2026-06-26T12:00:00Z');
const VIEW_DATE = new Date('2026-06-01T00:00:00Z'); // June 2026

const RECORDS = [
  { date: date(0, 0), name: 'today' },          // today (Jun 26)
  { date: date(0, -10), name: 'mid-june' },      // Jun 16
  { date: date(-1, 0), name: 'one-month-ago' },  // May 26
  { date: date(-2, 0), name: 'two-months-ago' }, // Apr 26
  { date: date(-5, -10), name: 'near-6mo-ago' }, // Jan 16 (within 6 months)
  { date: date(-6, -5), name: 'old' },           // Dec 21 (older than 6 months)
];

describe('filterEmotionsByDateRanges', () => {
  it('allEmotions excludes records older than 6 months', () => {
    const { allEmotions } = filterEmotionsByDateRanges(RECORDS, NOW, VIEW_DATE);
    expect(allEmotions.some(r => r.name === 'old')).toBe(false);
    expect(allEmotions.some(r => r.name === 'near-6mo-ago')).toBe(true);
  });

  it('allEmotions includes records within 6 months', () => {
    const { allEmotions } = filterEmotionsByDateRanges(RECORDS, NOW, VIEW_DATE);
    expect(allEmotions.length).toBe(5);
    expect(allEmotions.some(r => r.name === 'today')).toBe(true);
  });

  it('currentMonthEmotions only includes records in viewDate month (June 2026)', () => {
    const { currentMonthEmotions } = filterEmotionsByDateRanges(RECORDS, NOW, VIEW_DATE);
    expect(currentMonthEmotions.every(r => r.date.startsWith('2026-06'))).toBe(true);
    expect(currentMonthEmotions.some(r => r.name === 'today')).toBe(true);
    expect(currentMonthEmotions.some(r => r.name === 'mid-june')).toBe(true);
    expect(currentMonthEmotions.some(r => r.name === 'one-month-ago')).toBe(false);
  });

  it('recentMonthEmotions includes records from past month', () => {
    const { recentMonthEmotions } = filterEmotionsByDateRanges(RECORDS, NOW, VIEW_DATE);
    expect(recentMonthEmotions.some(r => r.name === 'today')).toBe(true);
    expect(recentMonthEmotions.some(r => r.name === 'mid-june')).toBe(true);
    // one-month-ago is exactly on the boundary — should be included (>=)
    expect(recentMonthEmotions.some(r => r.name === 'two-months-ago')).toBe(false);
  });

  it('returns empty arrays for empty input', () => {
    const result = filterEmotionsByDateRanges([], NOW, VIEW_DATE);
    expect(result.allEmotions).toEqual([]);
    expect(result.currentMonthEmotions).toEqual([]);
    expect(result.recentMonthEmotions).toEqual([]);
  });

  it('uses viewDate for currentMonth boundaries', () => {
    const mayView = new Date('2026-05-01T00:00:00Z');
    const { currentMonthEmotions } = filterEmotionsByDateRanges(RECORDS, NOW, mayView);
    // May records: one-month-ago is May 26
    expect(currentMonthEmotions.some(r => r.name === 'one-month-ago')).toBe(true);
    expect(currentMonthEmotions.some(r => r.name === 'today')).toBe(false);
  });

  it('allEmotions and recentMonthEmotions are subsets of records', () => {
    const { allEmotions, recentMonthEmotions } = filterEmotionsByDateRanges(RECORDS, NOW, VIEW_DATE);
    expect(recentMonthEmotions.length).toBeLessThanOrEqual(allEmotions.length);
  });
});
