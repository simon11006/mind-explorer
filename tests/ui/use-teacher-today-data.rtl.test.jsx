// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, collection: vi.fn(), query: vi.fn(), where: vi.fn(), getDocs: vi.fn(),
}));

vi.mock('../../src/data/students-repository.js', () => ({
  queryStudents: vi.fn(),
}));

vi.mock('../../src/data/emotions-repository.js', () => ({
  fetchStudentEmotionRecords: vi.fn(),
  fetchClassEmotionRecordsByDate: vi.fn(),
}));

vi.mock('../../src/data/teacher-today-repository.js', () => ({
  fetchPendingCounselingRequests: vi.fn(),
  fetchUnansweredWorryPosts: vi.fn(),
  fetchScheduledCounselingForDate: vi.fn(),
  fetchTodayAIChatSessions: vi.fn(),
}));

vi.mock('../../src/ui/teacher-today/today-summary.js', () => ({
  computeTeacherTodayStats: vi.fn(),
}));

import { useTeacherTodayData } from '../../src/ui/teacher-today/useTeacherTodayData.js';
import { queryStudents } from '../../src/data/students-repository.js';
import { fetchClassEmotionRecordsByDate } from '../../src/data/emotions-repository.js';
import {
  fetchPendingCounselingRequests,
  fetchUnansweredWorryPosts,
  fetchScheduledCounselingForDate,
  fetchTodayAIChatSessions,
} from '../../src/data/teacher-today-repository.js';
import { computeTeacherTodayStats } from '../../src/ui/teacher-today/today-summary.js';

const TEACHER_INFO = { school: 'A초', grade: '5', class: '1' };
const TODAY = '2026-06-27';

beforeEach(() => {
  vi.clearAllMocks();
  queryStudents.mockResolvedValue([{ id: 's1', name: '홍길동' }]);
  fetchClassEmotionRecordsByDate.mockResolvedValue([]);
  fetchPendingCounselingRequests.mockResolvedValue([]);
  fetchUnansweredWorryPosts.mockResolvedValue([]);
  fetchScheduledCounselingForDate.mockResolvedValue([]);
  fetchTodayAIChatSessions.mockResolvedValue([]);
  computeTeacherTodayStats.mockReturnValue({ total: 1, participated: 0, notParticipated: ['s1'], attentionNeeded: 0 });
});

describe('useTeacherTodayData', () => {
  it('starts with loading=true', () => {
    const { result } = renderHook(() => useTeacherTodayData(TEACHER_INFO, TODAY));
    expect(result.current.loading).toBe(true);
  });

  it('loads data and sets loading=false', async () => {
    const { result } = renderHook(() => useTeacherTodayData(TEACHER_INFO, TODAY));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.students).toHaveLength(1);
    expect(fetchClassEmotionRecordsByDate).toHaveBeenCalledTimes(1);
    expect(fetchClassEmotionRecordsByDate).toHaveBeenCalledWith(
      expect.objectContaining({ date: TODAY }),
      expect.any(Object),
    );
  });

  it('retries the class roster with string grade and class values', async () => {
    queryStudents
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: 's1', name: '학생' }]);

    const { result } = renderHook(() => useTeacherTodayData(TEACHER_INFO, TODAY));
    await act(async () => {});

    expect(result.current.students).toHaveLength(1);
    expect(queryStudents).toHaveBeenNthCalledWith(1, [
      ['school', '==', TEACHER_INFO.school],
      ['grade', '==', 5],
      ['class', '==', 1],
    ], expect.any(Object));
    expect(queryStudents).toHaveBeenNthCalledWith(2, [
      ['school', '==', TEACHER_INFO.school],
      ['grade', '==', '5'],
      ['class', '==', '1'],
    ], expect.any(Object));
  });

  it('does not fetch when teacherInfo is null', async () => {
    const { result } = renderHook(() => useTeacherTodayData(null, TODAY));
    await act(async () => {});
    expect(queryStudents).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(true);
  });

  it('sets error on fetch failure', async () => {
    queryStudents.mockRejectedValue(new Error('권한 없음'));
    const { result } = renderHook(() => useTeacherTodayData(TEACHER_INFO, TODAY));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('권한 없음');
  });

  it('exposes refetch function', () => {
    const { result } = renderHook(() => useTeacherTodayData(TEACHER_INFO, TODAY));
    expect(typeof result.current.refetch).toBe('function');
  });
});
