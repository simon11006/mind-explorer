import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../src/app/firebase.js', () => ({
  db: {},
  collection: vi.fn((db, name) => ({ _name: name })),
  query: vi.fn((...args) => args),
  where: vi.fn((field, op, value) => ({ _where: [field, op, value] })),
  getDocs: vi.fn(),
  limit: vi.fn(n => ({ _limit: n })),
}));

vi.mock('../../src/data/students-repository.js', () => ({
  queryStudents: vi.fn(),
}));

import { fetchSystemStats } from '../../src/data/system-stats-repository.js';
import { getDocs } from '../../src/app/firebase.js';
import { queryStudents } from '../../src/data/students-repository.js';

beforeEach(() => {
  vi.clearAllMocks();
});

function makeSnapshot(size) {
  return { size };
}

describe('fetchSystemStats', () => {
  it('returns exact counts when all collections have fewer than 1000 docs', async () => {
    getDocs.mockResolvedValue(makeSnapshot(42));
    queryStudents.mockResolvedValue([
      { school: 'A초등학교' },
      { school: 'B초등학교' },
      { school: 'A초등학교' },
    ]);

    const stats = await fetchSystemStats();
    expect(stats.teachers).toBe(42);
    expect(stats.students).toBe(42);
    expect(stats.emotions).toBe(42);
    expect(stats.schools).toBe(2);
  });

  it('returns "1000+" when collection has exactly 1000 docs', async () => {
    getDocs.mockResolvedValueOnce(makeSnapshot(1000))  // teachers
      .mockResolvedValueOnce(makeSnapshot(1000))       // students (approx)
      .mockResolvedValueOnce(makeSnapshot(1000))       // emotions (approx)
      .mockResolvedValue(makeSnapshot(999));            // range checks → <2000
    queryStudents.mockResolvedValue([]);

    const stats = await fetchSystemStats();
    expect(stats.teachers).toBe('1000+');
  });

  it('returns "5000+" when collection has 5000 docs at every range', async () => {
    getDocs.mockResolvedValue(makeSnapshot(5000));
    queryStudents.mockResolvedValue([]);

    const stats = await fetchSystemStats();
    expect(stats.teachers).toBe('5000+');
  });

  it('excludes 전체관리 from school count', async () => {
    getDocs.mockResolvedValue(makeSnapshot(1));
    queryStudents.mockResolvedValue([
      { school: '전체관리' },
      { school: 'A초등학교' },
    ]);

    const { schools } = await fetchSystemStats();
    expect(schools).toBe(1);
  });

  it('handles empty student list (0 schools)', async () => {
    getDocs.mockResolvedValue(makeSnapshot(0));
    queryStudents.mockResolvedValue([]);

    const stats = await fetchSystemStats();
    expect(stats.schools).toBe(0);
    expect(stats.teachers).toBe(0);
  });
});
