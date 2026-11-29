// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, doc: vi.fn(), collection: vi.fn(), query: vi.fn(), where: vi.fn(), orderBy: vi.fn(), limit: vi.fn(), getDoc: vi.fn(), getDocs: vi.fn(),
  addDoc: vi.fn(), updateDoc: vi.fn(), deleteDoc: vi.fn(), writeBatch: vi.fn(),
}));

vi.mock('../../src/data/student-batch-repository.js', () => ({
  fetchBatchStudentEmotions: vi.fn(),
  fetchBatchStudentTests: vi.fn(),
}));

import { useTeacherStudentsData } from '../../src/ui/teacher-students/useTeacherStudentsData.js';
import { fetchBatchStudentEmotions, fetchBatchStudentTests } from '../../src/data/student-batch-repository.js';

const TEACHER_INFO = { school: '처인초', grade: '4', class: '1' };

const STUDENTS = [
  { id: 's1', number: 1, name: '권율', gender: '남' },
  { id: 's2', number: 2, name: '박정환', gender: '남' },
];

beforeEach(() => {
  vi.clearAllMocks();
  window.getStudentsByClass = vi.fn().mockResolvedValue(STUDENTS);
  window.StudentManagement = { students: [], filteredStudents: [] };
  fetchBatchStudentEmotions.mockResolvedValue({});
  fetchBatchStudentTests.mockResolvedValue({});
});

describe('useTeacherStudentsData', () => {
  it('starts with loading=true', () => {
    const { result } = renderHook(() => useTeacherStudentsData(TEACHER_INFO));
    expect(result.current.loading).toBe(true);
  });

  it('loads roster then batch data, ending with rowsLoading=false', async () => {
    const { result } = renderHook(() => useTeacherStudentsData(TEACHER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.studentCount).toBe(2);
    expect(result.current.rowsLoading).toBe(false);
    expect(result.current.rows).toHaveLength(2);
    expect(window.getStudentsByClass).toHaveBeenCalledWith('처인초', '4', '1');
  });

  it('does not fetch when teacherInfo is missing fields', async () => {
    const { result } = renderHook(() => useTeacherStudentsData({ school: '처인초' }));
    await act(async () => {});
    expect(window.getStudentsByClass).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });

  it('sets error on roster fetch failure', async () => {
    window.getStudentsByClass.mockRejectedValue(new Error('권한 없음'));
    const { result } = renderHook(() => useTeacherStudentsData(TEACHER_INFO));
    await act(async () => {});
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('권한 없음');
  });

  it('computes stats from batch emotion data after rows load', async () => {
    fetchBatchStudentEmotions.mockResolvedValue({
      s1: { recent: { intensity: 4 }, lastDate: new Date().toISOString().slice(0, 10), totalCount: 3 },
    });
    const { result } = renderHook(() => useTeacherStudentsData(TEACHER_INFO));
    await act(async () => {});
    expect(result.current.stats).toEqual({ active: 1, attention: 0, inactive: 1 });
  });

  it('filters rows by search keyword via onSearch', async () => {
    const { result } = renderHook(() => useTeacherStudentsData(TEACHER_INFO));
    await act(async () => {});
    act(() => {
      result.current.onSearch({ target: { value: '권율' } });
    });
    expect(result.current.rows).toHaveLength(1);
    expect(result.current.rows[0].name).toBe('권율');
    // 전체 카운트는 검색과 무관하게 유지(클래식 동작과 동일: studentCount=전체 학생 수)
    expect(result.current.studentCount).toBe(2);
  });

  it('sorts rows via onSortChange + toggles via onToggleSortOrder', async () => {
    const { result } = renderHook(() => useTeacherStudentsData(TEACHER_INFO));
    await act(async () => {});
    act(() => {
      result.current.onSortChange({ target: { value: 'name' } });
    });
    expect(result.current.rows.map((r) => r.name)).toEqual(['권율', '박정환']); // 가나다 순 asc(ㄱ<ㅂ)
    act(() => {
      result.current.onToggleSortOrder();
    });
    expect(result.current.sortOrder).toBe('desc');
    expect(result.current.rows.map((r) => r.name)).toEqual(['박정환', '권율']);
  });

  it('mirrors students/filteredStudents onto window.StudentManagement for legacy consumers', async () => {
    const { result } = renderHook(() => useTeacherStudentsData(TEACHER_INFO));
    await act(async () => {});
    expect(window.StudentManagement.students).toHaveLength(2);
    expect(window.StudentManagement.filteredStudents).toHaveLength(2);
    act(() => {
      result.current.onSearch({ target: { value: '권율' } });
    });
    expect(window.StudentManagement.filteredStudents).toHaveLength(1);
    expect(window.StudentManagement.students).toHaveLength(2); // 전체 목록은 그대로
  });

  it('exposes refetch function', () => {
    const { result } = renderHook(() => useTeacherStudentsData(TEACHER_INFO));
    expect(typeof result.current.refetch).toBe('function');
  });

  it('학생 번호 변경이 막히면 이유를 알리고 수정 창을 닫지 않는다', async () => {
    window.showNotification = vi.fn();
    window.getStudentsByClass.mockResolvedValue([{ ...STUDENTS[0], school: '처인초', grade: '4', class: '' }]);
    const { result } = renderHook(() => useTeacherStudentsData(TEACHER_INFO));
    await act(async () => {});
    act(() => result.current.openEditModal('s1'));
    let saved;
    await act(async () => { saved = await result.current.saveEdit({ name: '권율', number: '9', gender: '남' }); });
    expect(saved).toBe(false);
    expect(window.showNotification).toHaveBeenCalledWith(expect.stringContaining('비어 있는 값'), 'error');
    expect(result.current.editingStudent?.id).toBe('s1');
  });
});
