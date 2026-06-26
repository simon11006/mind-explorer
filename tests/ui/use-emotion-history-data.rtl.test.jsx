// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, collection: vi.fn(), query: vi.fn(), where: vi.fn(), getDocs: vi.fn(),
}));

vi.mock('../../src/data/emotions-repository.js', () => ({
  fetchStudentEmotionRecords: vi.fn(),
}));

vi.mock('../../src/data/emotion-history-filter.js', () => ({
  filterEmotionsByDateRanges: vi.fn(),
}));

import { useEmotionHistoryData } from '../../src/ui/emotion-history/useEmotionHistoryData.js';
import { fetchStudentEmotionRecords } from '../../src/data/emotions-repository.js';
import { filterEmotionsByDateRanges } from '../../src/data/emotion-history-filter.js';

const USER_INFO = { school: 'B초', grade: '6', class: '1', number: '5' };
const FILTERED = { allEmotions: [{}], currentMonthEmotions: [{}], recentMonthEmotions: [{}] };

beforeEach(() => {
  vi.clearAllMocks();
  delete window.calendarState;
  fetchStudentEmotionRecords.mockResolvedValue([{}]);
  filterEmotionsByDateRanges.mockReturnValue(FILTERED);
});

describe('useEmotionHistoryData', () => {
  it('starts with loading=true', () => {
    const { result } = renderHook(() => useEmotionHistoryData(USER_INFO));
    expect(result.current.loading).toBe(true);
  });

  it('loads data and sets loading=false', async () => {
    const { result } = renderHook(() => useEmotionHistoryData(USER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.data).toEqual(FILTERED);
    expect(result.current.error).toBeNull();
  });

  it('calls fetchStudentEmotionRecords with correct args', async () => {
    renderHook(() => useEmotionHistoryData(USER_INFO));
    await act(async () => {});
    expect(fetchStudentEmotionRecords).toHaveBeenCalledWith(
      { school: 'B초', grade: '6', class: '1', number: '5' },
      expect.any(Object)
    );
  });

  it('uses window.calendarState.viewDate when available', async () => {
    const viewDate = new Date('2026-05-01');
    window.calendarState = { viewDate };
    renderHook(() => useEmotionHistoryData(USER_INFO));
    await act(async () => {});
    const [, , passedViewDate] = filterEmotionsByDateRanges.mock.calls[0];
    expect(passedViewDate).toBe(viewDate);
  });

  it('sets error when fetch fails', async () => {
    fetchStudentEmotionRecords.mockRejectedValue(new Error('fetch 실패'));
    const { result } = renderHook(() => useEmotionHistoryData(USER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('fetch 실패');
    expect(result.current.data).toBeNull();
  });

  it('does not fetch when userInfo is null', async () => {
    renderHook(() => useEmotionHistoryData(null));
    await act(async () => {});
    expect(fetchStudentEmotionRecords).not.toHaveBeenCalled();
  });

  it('exposes refetch function', () => {
    const { result } = renderHook(() => useEmotionHistoryData(USER_INFO));
    expect(typeof result.current.refetch).toBe('function');
  });
});
