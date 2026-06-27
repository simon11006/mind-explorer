// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, collection: vi.fn(), query: vi.fn(), where: vi.fn(), getDocs: vi.fn(),
}));

vi.mock('../../src/ui/badges-collection/badges-view-model.js', () => ({
  computeBadgesViewModel: vi.fn(),
}));

import { useBadgesData } from '../../src/ui/badges-collection/useBadgesData.js';
import { getDocs } from '../../src/app/firebase.js';
import { computeBadgesViewModel } from '../../src/ui/badges-collection/badges-view-model.js';

const USER_INFO = { school: 'A초', grade: '5', class: '1', number: '3' };
const VIEW_MODEL = { earned: [], available: [] };

beforeEach(() => {
  vi.clearAllMocks();
  getDocs.mockResolvedValue({ empty: true, docs: [] });
  computeBadgesViewModel.mockReturnValue(VIEW_MODEL);
});

describe('useBadgesData', () => {
  it('starts with loading=true', () => {
    const { result } = renderHook(() => useBadgesData(USER_INFO));
    expect(result.current.loading).toBe(true);
  });

  it('sets viewModel after fetch resolves (no badges)', async () => {
    const { result } = renderHook(() => useBadgesData(USER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.viewModel).toEqual(VIEW_MODEL);
    expect(result.current.error).toBeNull();
  });

  it('passes userBadges from snapshot to computeBadgesViewModel', async () => {
    const badges = [{ id: 'b1' }];
    getDocs.mockResolvedValue({
      empty: false,
      docs: [{ data: () => ({ badges }) }],
    });
    renderHook(() => useBadgesData(USER_INFO));
    await act(async () => {});
    expect(computeBadgesViewModel).toHaveBeenCalledWith(
      expect.objectContaining({ userBadges: badges })
    );
  });

  it('sets error on fetch failure', async () => {
    getDocs.mockRejectedValue(new Error('권한 없음'));
    const { result } = renderHook(() => useBadgesData(USER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('권한 없음');
  });

  it('does not fetch when userInfo is null', async () => {
    const { result } = renderHook(() => useBadgesData(null));
    await act(async () => {});
    expect(getDocs).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(true);
  });
});
