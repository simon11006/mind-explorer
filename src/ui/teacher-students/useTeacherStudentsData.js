import { useState, useEffect, useCallback, useMemo } from 'react';
import { db, collection, query, where, orderBy, limit, getDocs } from '../../app/firebase.js';
import { fetchBatchStudentEmotions, fetchBatchStudentTests } from '../../data/student-batch-repository.js';
import {
  buildStudentRowViewModel,
  computeStudentStatus,
  calculateTestStatus,
  filterStudentsByKeyword,
  sortStudentsList,
  computeStudentManagementStats,
} from '../../data/student-row-view-model.js';

const fsDeps = { db, collection, query, where, orderBy, limit, getDocs };

function getEmotionCategoryLocal(emotion) {
  return typeof window !== 'undefined' && typeof window.getEmotionCategory === 'function'
    ? window.getEmotionCategory(emotion)
    : 'neutral';
}

function getEmotionIconLocal(emotion) {
  return typeof window !== 'undefined' && typeof window.getEmotionIcon === 'function'
    ? window.getEmotionIcon(emotion)
    : '😶';
}

// teacher/t-students-detail.js 등이 window.StudentManagement를 bare 식별자로 참조하므로
// (showStudentDetailByIndex/editStudent/deleteStudent), React가 데이터를 소유해도
// 이 전역 미러를 동기화해 기존 동작을 그대로 유지한다.
function syncLegacyStudentManagement(allStudents, filteredStudents, searchKeyword, sortBy, sortOrder) {
  if (typeof window === 'undefined' || !window.StudentManagement) return;
  window.StudentManagement.students = allStudents;
  window.StudentManagement.filteredStudents = filteredStudents;
  window.StudentManagement.searchKeyword = searchKeyword;
  window.StudentManagement.sortBy = sortBy;
  window.StudentManagement.sortOrder = sortOrder;
}

export function useTeacherStudentsData(teacherInfo) {
  const { school, grade, class: classNum } = teacherInfo || {};

  const [loading, setLoading] = useState(true);
  const [rowsLoading, setRowsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [allStudents, setAllStudents] = useState([]);
  const [emotionDataById, setEmotionDataById] = useState({});
  const [testDataById, setTestDataById] = useState({});
  const [searchKeyword, setSearchKeyword] = useState('');
  const [sortBy, setSortBy] = useState('number');
  const [sortOrder, setSortOrder] = useState('asc');

  const fetchRoster = useCallback(async () => {
    if (!school || !grade || !classNum) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const students = await window.getStudentsByClass(school, grade, classNum);
      setAllStudents(students || []);
    } catch (err) {
      console.error('useTeacherStudentsData 오류:', err);
      setError(err.message || '학생 목록 로드 실패');
      setAllStudents([]);
    } finally {
      setLoading(false);
    }
  }, [school, grade, classNum]);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster]);

  useEffect(() => {
    if (allStudents.length === 0) {
      setEmotionDataById({});
      setTestDataById({});
      setRowsLoading(false);
      return;
    }
    let cancelled = false;
    setRowsLoading(true);
    Promise.all([
      fetchBatchStudentEmotions(allStudents, fsDeps),
      fetchBatchStudentTests(allStudents, fsDeps, { calculateTestStatus }),
    ])
      .then(([emotions, tests]) => {
        if (cancelled) return;
        setEmotionDataById(emotions);
        setTestDataById(tests);
        setRowsLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('학생 배치 데이터 로딩 오류:', err);
        setRowsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [allStudents]);

  const filteredSorted = useMemo(
    () => sortStudentsList(filterStudentsByKeyword(allStudents, searchKeyword), sortBy, sortOrder),
    [allStudents, searchKeyword, sortBy, sortOrder]
  );

  useEffect(() => {
    syncLegacyStudentManagement(allStudents, filteredSorted, searchKeyword, sortBy, sortOrder);
  }, [allStudents, filteredSorted, searchKeyword, sortBy, sortOrder]);

  const rows = useMemo(
    () =>
      filteredSorted.map((student, index) => {
        const emotionData = emotionDataById[student.id] || null;
        const testStatus = testDataById[student.id] || null;
        const status = rowsLoading ? null : computeStudentStatus(emotionData);
        return buildStudentRowViewModel(student, emotionData, testStatus, status, index, { loading: rowsLoading }, {
          getEmotionCategory: getEmotionCategoryLocal,
          getEmotionIcon: getEmotionIconLocal,
        });
      }),
    [filteredSorted, emotionDataById, testDataById, rowsLoading]
  );

  const stats = useMemo(
    () => (rowsLoading ? null : computeStudentManagementStats(allStudents, emotionDataById)),
    [allStudents, emotionDataById, rowsLoading]
  );

  const onSearch = useCallback((event) => {
    setSearchKeyword(event.target.value.toLowerCase());
  }, []);

  const onSortChange = useCallback((event) => {
    setSortBy(event.target.value);
  }, []);

  const onToggleSortOrder = useCallback(() => {
    setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  }, []);

  return {
    loading,
    rowsLoading,
    error,
    studentCount: allStudents.length,
    rows,
    stats,
    sortOrder,
    onSearch,
    onSortChange,
    onToggleSortOrder,
    refetch: fetchRoster,
  };
}
