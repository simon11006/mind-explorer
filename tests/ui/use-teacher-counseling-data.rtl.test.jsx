// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, collection: vi.fn(), query: vi.fn(), where: vi.fn(), getDocs: vi.fn(), orderBy: vi.fn(),
}));

vi.mock('../../src/data/counseling-requests-repository.js', () => ({
  queryCounselingRequests: vi.fn(),
}));

vi.mock('../../src/data/counseling-records-repository.js', () => ({
  queryCounselingRecords: vi.fn(),
}));

import { useTeacherCounselingData } from '../../src/ui/teacher-counseling/useTeacherCounselingData.js';
import { queryCounselingRequests } from '../../src/data/counseling-requests-repository.js';
import { queryCounselingRecords } from '../../src/data/counseling-records-repository.js';

const TEACHER_INFO = { school: 'A초', grade: '5', class: '1' };

const todayStr = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

beforeEach(() => {
  vi.clearAllMocks();
  queryCounselingRequests.mockResolvedValue([]);
  queryCounselingRecords.mockResolvedValue([]);
});

describe('useTeacherCounselingData', () => {
  it('starts with loading=true', () => {
    const { result } = renderHook(() => useTeacherCounselingData(TEACHER_INFO));
    expect(result.current.loading).toBe(true);
  });

  it('sets loading=false and error=null on success', async () => {
    const { result } = renderHook(() => useTeacherCounselingData(TEACHER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('computes newRequestsCount from requests with status=requested', async () => {
    queryCounselingRequests.mockResolvedValue([
      { id: '1', status: 'requested' },
      { id: '2', status: 'completed' },
      { id: '3', status: 'requested' },
    ]);
    const { result } = renderHook(() => useTeacherCounselingData(TEACHER_INFO));
    await act(async () => {});
    expect(result.current.newRequestsCount).toBe(2);
  });

  it('computes todayScheduleCount from records dated today with status=scheduled', async () => {
    queryCounselingRecords.mockResolvedValue([
      { id: 'a', date: todayStr(), status: 'scheduled' },
      { id: 'b', date: todayStr(), status: 'completed' },
      { id: 'c', date: '2000-01-01', status: 'scheduled' },
    ]);
    const { result } = renderHook(() => useTeacherCounselingData(TEACHER_INFO));
    await act(async () => {});
    expect(result.current.todayScheduleCount).toBe(1);
  });

  it('does not fetch when teacherInfo is null', async () => {
    const { result } = renderHook(() => useTeacherCounselingData(null));
    await act(async () => {});
    expect(queryCounselingRequests).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(true);
  });

  it('sets error on fetch failure', async () => {
    queryCounselingRequests.mockRejectedValue(new Error('Firestore 오류'));
    const { result } = renderHook(() => useTeacherCounselingData(TEACHER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('Firestore 오류');
  });
});
