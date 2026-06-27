// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, collection: vi.fn(), query: vi.fn(), where: vi.fn(), getDocs: vi.fn(),
}));

vi.mock('../../src/data/test-results-repository.js', () => ({
  queryTestResults: vi.fn(),
}));

vi.mock('../../src/data/worry-stats.js', () => ({
  computeWorryStats: vi.fn(),
}));

import { useTeacherWorryBoardData } from '../../src/ui/teacher-worry-board/useTeacherWorryBoardData.js';
import { queryTestResults } from '../../src/data/test-results-repository.js';
import { computeWorryStats } from '../../src/data/worry-stats.js';

const TEACHER_INFO = { school: 'A초', grade: '5', class: '1' };
const STATS = { total: 10, unanswered: 3, solved: 7, comments: 15 };

beforeEach(() => {
  vi.clearAllMocks();
  queryTestResults.mockResolvedValue([]);
  computeWorryStats.mockReturnValue(STATS);
});

describe('useTeacherWorryBoardData', () => {
  it('starts with loading=true', () => {
    const { result } = renderHook(() => useTeacherWorryBoardData(TEACHER_INFO));
    expect(result.current.loading).toBe(true);
  });

  it('loads stats and sets loading=false', async () => {
    const { result } = renderHook(() => useTeacherWorryBoardData(TEACHER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.stats).toEqual(STATS);
  });

  it('calls queryTestResults with "worry" collection', async () => {
    renderHook(() => useTeacherWorryBoardData(TEACHER_INFO));
    await act(async () => {});
    expect(queryTestResults).toHaveBeenCalledWith(
      'worry',
      expect.any(Array),
      expect.any(Object)
    );
  });

  it('does not fetch when teacherInfo is null', async () => {
    const { result } = renderHook(() => useTeacherWorryBoardData(null));
    await act(async () => {});
    expect(queryTestResults).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(true);
  });

  it('sets error on fetch failure', async () => {
    queryTestResults.mockRejectedValue(new Error('Firestore 오류'));
    const { result } = renderHook(() => useTeacherWorryBoardData(TEACHER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('Firestore 오류');
  });
});
