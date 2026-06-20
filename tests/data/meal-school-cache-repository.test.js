import { describe, expect, it, vi } from 'vitest';
import {
  fetchMealSchoolInfo,
  mealSchoolCacheKey,
  saveMealSchoolInfo,
} from '../../src/data/meal-school-cache-repository.js';

describe('meal school cache repository', () => {
  it('builds stable cache keys', () => {
    expect(mealSchoolCacheKey({ school: 'Alpha 초', grade: 3, class: '2반' })).toBe('Alpha초_3_2반');
  });

  it('fetches saved NEIS info', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      getDoc: vi.fn(async () => ({
        exists: () => true,
        data: () => ({ neisInfo: { SCHUL_NM: 'Alpha' } }),
      })),
    };

    await expect(fetchMealSchoolInfo({ school: 'Alpha', grade: 3, class: 2 }, deps))
      .resolves.toEqual({ SCHUL_NM: 'Alpha' });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'schoolSettings', 'Alpha_3_2');
  });

  it('saves NEIS info with timestamp', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      setDoc: vi.fn(async () => undefined),
    };

    await expect(saveMealSchoolInfo(
      { school: 'Alpha', grade: 3, class: 2 },
      { SCHUL_NM: 'Alpha' },
      deps,
      () => '2026-06-20T00:00:00.000Z'
    )).resolves.toEqual({
      id: 'Alpha_3_2',
      neisInfo: { SCHUL_NM: 'Alpha' },
      savedAt: '2026-06-20T00:00:00.000Z',
    });
    expect(deps.setDoc).toHaveBeenCalledWith(
      { kind: 'doc', args: [deps.db, 'schoolSettings', 'Alpha_3_2'] },
      { neisInfo: { SCHUL_NM: 'Alpha' }, savedAt: '2026-06-20T00:00:00.000Z' }
    );
  });
});
