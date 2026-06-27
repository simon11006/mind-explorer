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

import { useStudentRecordsData } from '../../src/ui/student-records/useStudentRecordsData.js';
import { fetchStudentEmotionRecords } from '../../src/data/emotions-repository.js';
import { fetchStudentRecordTests } from '../../src/data/student-records-repository.js';

const USER_INFO = { school: 'A초', grade: '5', class: '1', number: '3', studentNumber: '3' };
const EMOTIONS = [{ id: 'e1' }];
const TESTS = { sct: [{}], htp: [], worry: [], personality: [], relationship: [] };

beforeEach(() => {
  vi.clearAllMocks();
  fetchStudentEmotionRecords.mockResolvedValue(EMOTIONS);
  fetchStudentRecordTests.mockResolvedValue(TESTS);
});

describe('useStudentRecordsData', () => {
  it('starts with loading=true', () => {
    const { result } = renderHook(() => useStudentRecordsData(USER_INFO));
    expect(result.current.loading).toBe(true);
  });

  it('loads data and sets loading=false', async () => {
    const { result } = renderHook(() => useStudentRecordsData(USER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('');
    expect(result.current.data.emotions).toEqual(EMOTIONS);
    expect(result.current.data.tests).toEqual(TESTS);
  });

  it('does not fetch when userInfo is null', async () => {
    const { result } = renderHook(() => useStudentRecordsData(null));
    await act(async () => {});
    expect(fetchStudentEmotionRecords).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(true);
  });

  it('sets error message on fetch failure', async () => {
    fetchStudentEmotionRecords.mockRejectedValue(new Error('네트워크 오류'));
    const { result } = renderHook(() => useStudentRecordsData(USER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('네트워크 오류');
  });

  it('exposes refetch function', () => {
    const { result } = renderHook(() => useStudentRecordsData(USER_INFO));
    expect(typeof result.current.refetch).toBe('function');
  });
});
