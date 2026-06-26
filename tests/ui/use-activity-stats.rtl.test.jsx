// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, collection: vi.fn(), query: vi.fn(), where: vi.fn(), getDocs: vi.fn(),
}));

vi.mock('../../src/data/emotions-repository.js', () => ({
  fetchStudentEmotionRecords: vi.fn(),
}));

vi.mock('../../src/data/student-records-repository.js', () => ({
  fetchStudentRecordTests: vi.fn(),
}));

import { useActivityStats } from '../../src/ui/student-profile/useActivityStats.js';
import { fetchStudentEmotionRecords } from '../../src/data/emotions-repository.js';
import { fetchStudentRecordTests } from '../../src/data/student-records-repository.js';

const USER_INFO = { school: 'A초', grade: '5', class: '2', number: '10', id: 'u1' };

beforeEach(() => {
  vi.clearAllMocks();
  fetchStudentEmotionRecords.mockResolvedValue([]);
  fetchStudentRecordTests.mockResolvedValue({ sct: [], htp: [], worry: [], personality: [], relationship: [] });
});

describe('useActivityStats', () => {
  it('starts with loading=true', () => {
    const { result } = renderHook(() => useActivityStats(USER_INFO));
    expect(result.current.loading).toBe(true);
  });

  it('returns zero counts and loading=false when no records', async () => {
    const { result } = renderHook(() => useActivityStats(USER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.counts.emotionCount).toBe(0);
    expect(result.current.counts.sctCount).toBe(0);
  });

  it('returns correct counts when records exist', async () => {
    fetchStudentEmotionRecords.mockResolvedValue([{}, {}, {}]);
    fetchStudentRecordTests.mockResolvedValue({
      sct: [{}, {}],
      htp: [{}],
      worry: [{}, {}, {}],
      personality: [{}],
      relationship: [],
    });

    const { result } = renderHook(() => useActivityStats(USER_INFO));
    await act(async () => {});

    expect(result.current.loading).toBe(false);
    expect(result.current.counts.emotionCount).toBe(3);
    expect(result.current.counts.sctCount).toBe(2);
    expect(result.current.counts.htpCount).toBe(1);
    expect(result.current.counts.postCount).toBe(3);
    expect(result.current.counts.personalityCount).toBe(1);
    expect(result.current.counts.friendshipCount).toBe(0);
  });

  it('does not fetch when userInfo is null', async () => {
    const { result } = renderHook(() => useActivityStats(null));
    await act(async () => {});
    expect(fetchStudentEmotionRecords).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(true);
  });

  it('returns zero counts on fetch error', async () => {
    fetchStudentEmotionRecords.mockRejectedValue(new Error('네트워크 오류'));

    const { result } = renderHook(() => useActivityStats(USER_INFO));
    await act(async () => {});

    expect(result.current.loading).toBe(false);
    expect(result.current.counts.emotionCount).toBe(0);
  });
});
