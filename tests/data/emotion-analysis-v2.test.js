import { describe, expect, it } from 'vitest';
import { EMOTION_CATALOG } from '../../src/data/emotion-catalog.js';
import {
  analyzeEmotionRecords,
  buildCompleteEmotionDateRange,
  buildEmotionDateRange,
  emotionQuadrant,
  summarizeQuadrants,
} from '../../src/data/emotion-analysis-v2.js';

const comfortableHigh = EMOTION_CATALOG.find((emotion) => emotion.valence > 0 && emotion.energy > 0);
const comfortableLow = EMOTION_CATALOG.find((emotion) => emotion.valence > 0 && emotion.energy <= 0);
const uncomfortableHigh = EMOTION_CATALOG.find((emotion) => emotion.valence <= 0 && emotion.energy > 0);
const uncomfortableLow = EMOTION_CATALOG.find((emotion) => emotion.valence <= 0 && emotion.energy <= 0);

function record(emotion, date, number = 1, intensity = 3) {
  return { emotion: emotion.name, date, studentNumber: number, intensity };
}

describe('emotion-analysis-v2', () => {
  it('classifies all 54 emotion words into exactly one quadrant', () => {
    expect(EMOTION_CATALOG).toHaveLength(54);
    const quadrants = EMOTION_CATALOG.map((emotion) => emotionQuadrant(emotion.name));
    expect(quadrants.every(Boolean)).toBe(true);
    expect(new Set(quadrants)).toEqual(new Set([
      'comfortableHigh', 'comfortableLow', 'uncomfortableHigh', 'uncomfortableLow',
    ]));
  });

  it('combines the two comfortable and two uncomfortable quadrants without changing the total', () => {
    const summary = summarizeQuadrants([
      record(comfortableHigh, '2026-07-01'),
      record(comfortableLow, '2026-07-01'),
      record(uncomfortableHigh, '2026-07-01'),
      record(uncomfortableLow, '2026-07-01'),
    ]);
    expect(summary.comfortableRate).toBe(50);
    expect(summary.uncomfortableRate).toBe(50);
    expect(summary.comfortableRate + summary.uncomfortableRate).toBe(100);
  });

  it('labels weekly values with an understandable date range', () => {
    const range = buildEmotionDateRange(2, new Date('2026-07-19T23:59:59'));
    const analysis = analyzeEmotionRecords([
      record(comfortableHigh, '2026-07-19'),
    ], [{ id: 's1', number: 1, name: '학생' }], range);
    expect(analysis.weekly.at(-1).label).toBe('7/13');
    expect(analysis.weekly.at(-1).periodLabel).toBe('7월 13일 ~ 7월 19일');
  });

  it('uses the earliest class record as the start of the complete range', () => {
    const range = buildCompleteEmotionDateRange([
      record(comfortableHigh, '2026-03-12'),
      record(uncomfortableLow, '2026-07-01'),
    ], new Date('2026-07-19T12:00:00'));
    expect(range.startYMD).toBe('2026-03-12');
    expect(range.endYMD).toBe('2026-07-19');
  });

  it('keeps insufficient baseline data separate from risk status', () => {
    const endDate = new Date('2026-07-18T23:59:59');
    const range = buildEmotionDateRange(8, endDate);
    const analysis = analyzeEmotionRecords([
      record(uncomfortableHigh, '2026-07-17', 2, 5),
    ], [{ id: 's2', number: 2, name: '전입학생' }], range);
    expect(analysis.profiles[0].status.id).toBe('insufficient');
    expect(analysis.profiles[0].status.reason).toContain('충분하지');
  });

  it('marks repeated strong uncomfortable emotions for priority review when baseline exists', () => {
    const endDate = new Date('2026-07-18T23:59:59');
    const range = buildEmotionDateRange(8, endDate);
    const records = [
      record(comfortableLow, '2026-06-10', 1),
      record(comfortableLow, '2026-06-17', 1),
      record(uncomfortableHigh, '2026-07-10', 1, 5),
      record(uncomfortableHigh, '2026-07-16', 1, 4),
    ];
    const analysis = analyzeEmotionRecords(records, [{ id: 's1', number: 1, name: '학생' }], range);
    expect(analysis.profiles[0].status.id).toBe('priority');
    expect(analysis.profiles[0].status.highIntensity).toBe(2);
  });

  it('keeps the personal four-week baseline even when the class chart uses four weeks', () => {
    const endDate = new Date('2026-07-18T23:59:59');
    const range = buildEmotionDateRange(4, endDate);
    const analysis = analyzeEmotionRecords([
      record(comfortableLow, '2026-06-10', 1),
      record(uncomfortableHigh, '2026-07-16', 1, 4),
    ], [{ id: 's1', number: 1, name: '학생' }], range);
    expect(analysis.profiles[0].baseline.total).toBe(1);
    expect(analysis.profiles[0].recent.total).toBe(1);
    expect(analysis.profiles[0].comparisonPeriods.baseline).toBe('6월 7일 ~ 7월 4일');
    expect(analysis.profiles[0].comparisonPeriods.recent).toBe('7월 5일 ~ 7월 18일');
  });
});
