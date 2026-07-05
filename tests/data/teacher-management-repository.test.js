import { describe, it, expect } from 'vitest';
import {
  getSecurityQuestionText,
  computeTeacherStats,
  filterTeachers,
  sortTeachers,
  nextSortState,
  formatDeleteSummaryMessage,
  buildIdChangeConfirmMessage,
} from '../../src/data/teacher-management-repository.js';

describe('getSecurityQuestionText', () => {
  it('maps known keys to labels', () => {
    expect(getSecurityQuestionText('pet')).toBe('애완동물 이름');
    expect(getSecurityQuestionText('place')).toBe('기억에 남는 여행지');
  });

  it('falls back for unknown keys', () => {
    expect(getSecurityQuestionText('nope')).toBe('알 수 없음');
  });
});

describe('computeTeacherStats', () => {
  const now = new Date('2026-07-05T00:00:00');

  it('counts distinct schools', () => {
    const teachers = [{ school: 'A' }, { school: 'B' }, { school: 'A' }, {}];
    expect(computeTeacherStats(teachers, now).schoolCount).toBe(2);
  });

  it('counts recent logins within 7 days, new signups this month, and inactive (30+/never)', () => {
    const teachers = [
      { lastLogin: '2026-07-04T00:00:00', createdAt: '2026-07-01T00:00:00' }, // recent + new
      { lastLogin: '2026-05-01T00:00:00', createdAt: '2025-01-01T00:00:00' }, // inactive
      { lastLogin: null, createdAt: '2025-01-01T00:00:00' }, // never logged in -> inactive
    ];
    const stats = computeTeacherStats(teachers, now);
    expect(stats.recentActiveCount).toBe(1);
    expect(stats.newTeacherCount).toBe(1);
    expect(stats.inactiveTeacherCount).toBe(2);
  });
});

describe('filterTeachers', () => {
  const teachers = [
    { name: '김선생', school: '한국초', id: 'kim' },
    { name: '이선생', school: '탐험초', id: 'lee' },
  ];

  it('matches by name/school/id substring case-insensitively', () => {
    expect(filterTeachers(teachers, { search: '한국' })).toHaveLength(1);
    expect(filterTeachers(teachers, { search: 'LEE' })).toHaveLength(1);
    expect(filterTeachers(teachers, { search: 'zzz' })).toHaveLength(0);
  });

  it('filters by exact school when not "all"', () => {
    expect(filterTeachers(teachers, { school: '한국초' })).toEqual([teachers[0]]);
  });

  it('returns everything for empty search and school "all"', () => {
    expect(filterTeachers(teachers, {})).toHaveLength(2);
  });
});

describe('sortTeachers', () => {
  it('sorts by name ascending/descending (Korean locale)', () => {
    const teachers = [{ name: '이선생' }, { name: '김선생' }];
    expect(sortTeachers(teachers, 'name', 'asc').map((t) => t.name)).toEqual(['김선생', '이선생']);
    expect(sortTeachers(teachers, 'name', 'desc').map((t) => t.name)).toEqual(['이선생', '김선생']);
  });

  it('sorts numerically by grade/class/studentCount', () => {
    const teachers = [{ grade: '6' }, { grade: '3' }, { grade: '4' }];
    expect(sortTeachers(teachers, 'grade', 'asc').map((t) => t.grade)).toEqual(['3', '4', '6']);
  });

  it('does not mutate the input array', () => {
    const teachers = [{ name: '이선생' }, { name: '김선생' }];
    const original = [...teachers];
    sortTeachers(teachers, 'name', 'asc');
    expect(teachers).toEqual(original);
  });
});

describe('nextSortState', () => {
  it('toggles direction when the same column is clicked again', () => {
    expect(nextSortState('name', 'asc', 'name')).toEqual({ key: 'name', dir: 'desc' });
    expect(nextSortState('name', 'desc', 'name')).toEqual({ key: 'name', dir: 'asc' });
  });

  it('resets to asc when a different column is clicked', () => {
    expect(nextSortState('name', 'desc', 'school')).toEqual({ key: 'school', dir: 'asc' });
  });
});

describe('formatDeleteSummaryMessage', () => {
  it('sums test-type and counseling sub-counts into the message', () => {
    const msg = formatDeleteSummaryMessage(
      { name: '김선생', id: 'kim' },
      { students: 3, emotions: 5, sct_tests: 1, htp_tests: 2, counselingRecords: 1, counselingRequests: 1 }
    );
    expect(msg).toContain('김선생');
    expect(msg).toContain('학생 3명');
    expect(msg).toContain('검사 3');
    expect(msg).toContain('상담 2');
  });
});

describe('buildIdChangeConfirmMessage', () => {
  it('includes both old and new ids', () => {
    const msg = buildIdChangeConfirmMessage('oldid', 'newid');
    expect(msg).toContain('oldid');
    expect(msg).toContain('newid');
  });
});
