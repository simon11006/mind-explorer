// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, collection: vi.fn(), query: vi.fn(), where: vi.fn(), getDocs: vi.fn(),
}));

vi.mock('../../src/data/kfd-repository.js', () => ({
  fetchLatestKfdTest: vi.fn(),
}));

import { useKfdHistory } from '../../src/ui/kfd-history/useKfdHistory.js';
import { fetchLatestKfdTest } from '../../src/data/kfd-repository.js';

const USER = { school: 'A초', grade: '4', class: '1', number: '1', id: 'u1' };

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useKfdHistory', () => {
  it('starts with loading=true and test=null', () => {
    fetchLatestKfdTest.mockResolvedValue(null);
    const { result } = renderHook(() => useKfdHistory(USER));
    expect(result.current.loading).toBe(true);
    expect(result.current.test).toBeNull();
  });

  it('returns the fetched latest test once loaded', async () => {
    const test = { id: 't1', date: '2026-07-08', drawing: 'data:x', analysis: { greeting: 'hi' } };
    fetchLatestKfdTest.mockResolvedValue(test);
    const { result } = renderHook(() => useKfdHistory(USER));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.test).toEqual(test);
  });

  it('does not fetch when userInfo is null', async () => {
    const { result } = renderHook(() => useKfdHistory(null));
    await act(async () => {});
    expect(fetchLatestKfdTest).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
    expect(result.current.test).toBeNull();
  });

  it('returns test=null on fetch error', async () => {
    fetchLatestKfdTest.mockRejectedValue(new Error('네트워크 오류'));
    const { result } = renderHook(() => useKfdHistory(USER));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.test).toBeNull();
  });
});
