import { describe, expect, it, vi } from 'vitest';
import {
  findMealSchoolInfo,
  formatMealDate,
  getMealDataByDate,
  normalizeMealRows,
  normalizeSchoolInfoResponse,
} from '../../src/services/meal-service.js';

describe('meal service', () => {
  it('formats dates for NEIS', () => {
    expect(formatMealDate(new Date('2026-06-20T12:00:00+09:00'))).toBe('20260620');
  });

  it('normalizes school search responses', () => {
    expect(normalizeSchoolInfoResponse({ RESULT: { CODE: 'INFO-200' } })).toEqual([]);
    expect(normalizeSchoolInfoResponse({ schoolInfo: [null, { row: [{ SCHUL_NM: 'Alpha' }] }] })).toEqual([
      { SCHUL_NM: 'Alpha' },
    ]);
  });

  it('normalizes meal rows', () => {
    expect(normalizeMealRows({
      mealServiceDietInfo: [null, {
        row: [{ DDISH_NM: 'Rice<br/>Soup', CAL_INFO: '500 kcal', NTR_INFO: 'info' }],
      }],
    }, 2)).toEqual([{
      type: 'lunch',
      typeName: '중식',
      icon: '🍚',
      menu: ['Rice', 'Soup'],
      calorie: '500 kcal',
      nutrition: 'info',
    }]);
  });

  it('fetches school info and meal data with injected fetch', async () => {
    const fetchImpl = vi.fn(async (url) => ({
      json: async () => url.includes('schoolInfo')
        ? { schoolInfo: [null, { row: [{ SCHUL_NM: 'Alpha' }] }] }
        : { mealServiceDietInfo: [null, { row: [{ DDISH_NM: 'Rice', CAL_INFO: '', NTR_INFO: '' }] }] },
    }));

    await expect(findMealSchoolInfo({ apiKey: 'k', schoolName: 'Alpha', fetchImpl }))
      .resolves.toEqual([{ SCHUL_NM: 'Alpha' }]);

    const meal = await getMealDataByDate({
      apiKey: 'k',
      schoolInfo: { SCHUL_NM: 'Alpha', ATPT_OFCDC_SC_CODE: 'A', SD_SCHUL_CODE: 'S' },
      date: new Date('2026-06-20T12:00:00+09:00'),
      fetchImpl,
    });

    expect(meal.schoolName).toBe('Alpha');
    expect(meal.meals.length).toBe(3);
    expect(fetchImpl.mock.calls.some(([url]) => url.includes('MLSV_YMD=20260620'))).toBe(true);
  });
});
