import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/app/app-classic.js', () => ({ AppState: { currentUser: null } }));
vi.mock('../../src/app/firebase.js', () => ({
  db: {}, doc: vi.fn(), collection: vi.fn(), query: vi.fn(), where: vi.fn(),
  getDoc: vi.fn(), getDocs: vi.fn(), setDoc: vi.fn(),
}));

import { buildStudentEmotionAccess } from '../../src/ui/emotion-learning/effective-level.js';
import { emotionsForLevel } from '../../src/data/emotion-catalog.js';

describe('student-specific emotion access', () => {
  beforeEach(() => vi.clearAllMocks());

  it('keeps the class level and carries only individually learned words', () => {
    const access = buildStudentEmotionAccess(1, 0, { '서운해': '2026-07-16' });
    expect(Number(access)).toBe(1);
    expect(access.learnedEmotionNames).toEqual(['서운해']);
  });

  it('still advances the numeric level after a whole level is completed', () => {
    const access = buildStudentEmotionAccess(1, 2, { '서운해': '2026-07-16' });
    expect(Number(access)).toBe(3);
    expect(access.learnedEmotionNames).toEqual(['서운해']);
  });

  it('locks the compass during level-one preparation and opens it after the teacher starts', () => {
    const preparing = buildStudentEmotionAccess(1, 1, { '행복해': '2026-07-16' }, 'level-one-preparing');
    expect(emotionsForLevel(preparing)).toEqual([]);

    const active = buildStudentEmotionAccess(1, 1, { '행복해': '2026-07-16' }, 'level-one-active');
    expect(Number(active)).toBe(1);
    expect(emotionsForLevel(active).map((emotion) => emotion.name)).toContain('행복해');
  });
});
