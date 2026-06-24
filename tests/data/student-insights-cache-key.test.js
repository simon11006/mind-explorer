import { describe, it, expect } from 'vitest';
import {
  buildStudentCacheUserKey, simpleStudentHash, buildStudentInsightsCacheKey,
} from '../../src/data/student-insights-cache-key.js';

describe('buildStudentCacheUserKey', () => {
  it('joins school/grade/class/number with underscores', () => {
    expect(buildStudentCacheUserKey({ school: '한국초', grade: '4', class: '1', number: 1 }))
      .toBe('한국초_4_1_1');
  });
});

describe('simpleStudentHash', () => {
  it('is deterministic for the same input', () => {
    expect(simpleStudentHash('abc')).toBe(simpleStudentHash('abc'));
  });

  it('differs for different input (no collision for these cases)', () => {
    expect(simpleStudentHash('abc')).not.toBe(simpleStudentHash('abd'));
  });

  it('returns a non-negative base36 string', () => {
    const result = simpleStudentHash('hello world');
    expect(result).toMatch(/^[0-9a-z]+$/);
  });

  it('handles an empty string', () => {
    expect(simpleStudentHash('')).toBe('0');
  });
});

describe('buildStudentInsightsCacheKey', () => {
  it('combines userKey, language, and an emotion-data hash', () => {
    const emotions = [{ date: '2026-06-24', emotion: '행복해', intensity: 3, reason: '재밌었어요' }];
    const key = buildStudentInsightsCacheKey({ userKey: '한국초_4_1_1', currentLanguage: 'ko', emotions });
    expect(key).toMatch(/^student_emotion_insights_한국초_4_1_1_ko_[0-9a-z]+$/);
  });

  it('produces the same key for the same emotions and a different key when emotions change', () => {
    const base = { userKey: 'u', currentLanguage: 'ko' };
    const key1 = buildStudentInsightsCacheKey({ ...base, emotions: [{ date: '2026-06-24', emotion: '행복해', intensity: 3 }] });
    const key2 = buildStudentInsightsCacheKey({ ...base, emotions: [{ date: '2026-06-24', emotion: '행복해', intensity: 3 }] });
    const key3 = buildStudentInsightsCacheKey({ ...base, emotions: [{ date: '2026-06-24', emotion: '슬퍼', intensity: 3 }] });
    expect(key1).toBe(key2);
    expect(key1).not.toBe(key3);
  });
});
