// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../../src/data/system-stats-repository.js', () => ({
  fetchSystemStats: vi.fn(),
}));

import { useSystemStatsData } from '../../src/ui/teacher-settings/useSystemStatsData.js';
import { fetchSystemStats } from '../../src/data/system-stats-repository.js';

const STATS = { teachers: 5, students: 120, schools: 2, emotions: '1000+' };

beforeEach(() => {
  vi.clearAllMocks();
  fetchSystemStats.mockResolvedValue(STATS);
});

describe('useSystemStatsData', () => {
  it('starts with loading=true and stats=null', () => {
    const { result } = renderHook(() => useSystemStatsData());
    expect(result.current.loading).toBe(true);
    expect(result.current.stats).toBeNull();
  });

  it('populates stats after fetch resolves', async () => {
    const { result } = renderHook(() => useSystemStatsData());
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.stats).toEqual(STATS);
    expect(result.current.error).toBeNull();
  });

  it('sets error on fetch failure', async () => {
    fetchSystemStats.mockRejectedValue(new Error('Firestore 오류'));
    const { result } = renderHook(() => useSystemStatsData());
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.stats).toBeNull();
    expect(result.current.error).toBe('Firestore 오류');
  });

  it('exposes refetch that re-fetches data', async () => {
    const { result } = renderHook(() => useSystemStatsData());
    await act(async () => {});
    expect(fetchSystemStats).toHaveBeenCalledTimes(1);
    await act(async () => { await result.current.refetch(); });
    expect(fetchSystemStats).toHaveBeenCalledTimes(2);
  });

  it('resets to loading on refetch', async () => {
    const { result } = renderHook(() => useSystemStatsData());
    await act(async () => {});
    act(() => { result.current.refetch(); });
    expect(result.current.loading).toBe(true);
  });
});
