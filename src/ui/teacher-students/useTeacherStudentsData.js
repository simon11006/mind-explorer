import { useState, useEffect, useCallback, useMemo } from 'react';
import { db, doc, collection, query, where, orderBy, limit, getDoc, getDocs, addDoc, updateDoc, deleteDoc, writeBatch } from '../../app/firebase.js';
import { fetchBatchStudentEmotions, fetchBatchStudentTests } from '../../data/student-batch-repository.js';
import {
  buildStudentRowViewModel,
  computeStudentStatus,
  calculateTestStatus,
  filterStudentsByKeyword,
  sortStudentsList,
  computeStudentManagementStats,
} from '../../data/student-row-view-model.js';
import { createStudent, updateStudentById, deleteStudentById } from '../../data/students-repository.js';
import { deleteEmotionsByConditions } from '../../data/emotions-repository.js';
import { deleteTestResultsByConditions } from '../../data/test-results-repository.js';
import {
  findDuplicateStudentNumber,
  saveStudentEdit,
  deleteStudentCascade,
  formatDeleteSummary,
  parseStudentCsv,
  readExcelFileAsCsv,
  saveBulkStudents,
  downloadStudentTemplate,
  generateRandomPassword,
} from '../../data/student-management-repository.js';
import { showModal } from '../../app/app-classic.js';
import { STUDENT_STATUS_HELP_HTML } from '../../data/student-status-help-content.js';

const fsDeps = { db, doc, collection, query, where, orderBy, limit, getDoc, getDocs, addDoc, updateDoc, deleteDoc, writeBatch };
const crudDeps = { ...fsDeps, createStudent, updateStudentById, deleteStudentById, deleteEmotionsByConditions, deleteTestResultsByConditions };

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

function notify(message, type = 'info') {
  if (typeof window !== 'undefined' && typeof window.showNotification === 'function') {
    window.showNotification(message, type);
  }
}

export function useTeacherStudentsData(teacherInfo, isAdminMode = false) {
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

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalTab, setAddModalTab] = useState('bulk');
  const [editingStudent, setEditingStudent] = useState(null);
  const [bulkProgress, setBulkProgress] = useState(null); // { percent, text } | null
  const [tooltip, setTooltip] = useState(null); // { text, left, top } | null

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

      // 다른 탭(예: 오늘 마음 날씨)에서 특정 학생 프로필로 바로 이동하도록 남겨둔 신호.
      // (teacher/t-today.js의 viewStudentProfile()이 설정 — 그대로 보존)
      if (window.selectedStudent) {
        const target = (students || []).find((s) => s.number === window.selectedStudent);
        window.selectedStudent = null;
        if (target) {
          if (typeof window.showStudentDetailFull === 'function') {
            window.showStudentDetailFull(target);
          } else if (typeof window.showStudentDetail === 'function') {
            window.showStudentDetail(target);
          }
        }
      }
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

  const openAddModal = useCallback(() => { setAddModalTab('bulk'); setAddModalOpen(true); }, []);
  const closeAddModal = useCallback(() => { setAddModalOpen(false); setBulkProgress(null); }, []);

  const openEditModal = useCallback((studentId) => {
    const student = allStudents.find((s) => s.id === studentId);
    if (student) setEditingStudent(student);
  }, [allStudents]);
  const closeEditModal = useCallback(() => setEditingStudent(null), []);

  const submitIndividualStudent = useCallback(async (formValues) => {
    const studentNumber = (formValues.number || '').trim();
    const studentName = (formValues.name || '').trim();
    const studentGender = (formValues.gender || '').trim();
    const studentPassword = (formValues.password || '').trim();

    if (!studentNumber) { notify('학생 번호를 입력해주세요.', 'error'); return false; }
    if (!studentName) { notify('학생 이름을 입력해주세요.', 'error'); return false; }
    if (!studentGender) { notify('성별을 선택해주세요.', 'error'); return false; }
    if (!studentPassword) { notify('비밀번호를 입력해주세요.', 'error'); return false; }

    try {
      const student = {
        number: parseInt(studentNumber, 10),
        name: studentName,
        gender: studentGender,
        password: studentPassword,
        school, grade, class: classNum,
        createdAt: new Date().toISOString(),
      };
      await saveBulkStudents([student], allStudents, crudDeps);
      notify('학생이 성공적으로 등록되었습니다.', 'success');
      closeAddModal();
      await fetchRoster();
      return true;
    } catch (err) {
      console.error('학생 등록 실패:', err);
      notify('학생 등록에 실패했습니다: ' + err.message, 'error');
      return false;
    }
  }, [school, grade, classNum, allStudents, closeAddModal, fetchRoster]);

  const submitBulkFile = useCallback(async (file) => {
    setBulkProgress({ percent: 0, text: '파일을 읽는 중...' });
    try {
      const csv = await readExcelFileAsCsv(file, window.XLSX);
      setBulkProgress({ percent: 30, text: '데이터를 처리하는 중...' });

      const students = parseStudentCsv(csv, { school, grade, class: classNum });
      setBulkProgress({ percent: 60, text: '학생 정보를 저장하는 중...' });

      await saveBulkStudents(students, allStudents, crudDeps);
      setBulkProgress({ percent: 100, text: '완료!' });

      setTimeout(async () => {
        notify(`${students.length}명의 학생이 성공적으로 등록되었습니다.`, 'success');
        closeAddModal();
        await fetchRoster();
      }, 1000);
    } catch (err) {
      console.error('일괄 업로드 오류:', err);
      setBulkProgress(null);
      notify('파일 업로드 중 오류가 발생했습니다: ' + err.message, 'error');
    }
  }, [school, grade, classNum, allStudents, closeAddModal, fetchRoster]);

  const downloadTemplate = useCallback(() => downloadStudentTemplate(window.XLSX), []);

  const saveEdit = useCallback(async (formValues) => {
    if (!editingStudent) return false;
    try {
      const newNumber = parseInt(formValues.number, 10);
      if (newNumber !== editingStudent.number) {
        const duplicate = findDuplicateStudentNumber(allStudents, editingStudent.id, newNumber, {
          school: editingStudent.school, grade: editingStudent.grade, class: editingStudent.class,
        });
        if (duplicate) {
          notify(`같은 학급에 ${newNumber}번이 이미 있습니다. (학생: ${duplicate.name})\n다른 번호를 선택해주세요.`, 'error');
          return false;
        }
      }

      const result = await saveStudentEdit(editingStudent, formValues, isAdminMode, crudDeps);

      let successMessage = '학생 정보가 수정되었습니다.';
      if (result.passwordChanged) successMessage = '학생 정보와 비밀번호가 수정되었습니다.';
      if (result.relatedDataChanged) successMessage += '\n관련된 기존 데이터도 함께 업데이트되었습니다.';
      notify(successMessage, 'success');

      closeEditModal();
      await fetchRoster();
      return true;
    } catch (err) {
      console.error('학생 수정 오류:', err);
      notify(err.userMessage || '학생 정보 수정 중 오류가 발생했습니다.', 'error');
      return false;
    }
  }, [editingStudent, allStudents, isAdminMode, closeEditModal, fetchRoster]);

  const deleteStudent = useCallback(async (studentId) => {
    if (!window.confirm('정말로 이 학생을 삭제하시겠습니까?\n관련된 모든 데이터가 함께 삭제됩니다.')) {
      return false;
    }
    const student = allStudents.find((s) => s.id === studentId);
    if (!student) {
      notify('학생 정보를 찾을 수 없습니다.', 'error');
      return false;
    }
    try {
      const counts = await deleteStudentCascade(student, crudDeps);
      notify(formatDeleteSummary(counts), 'success');
      await fetchRoster();
      return true;
    } catch (err) {
      console.error('학생 삭제 오류:', err);
      notify('학생 삭제 중 오류가 발생했습니다.', 'error');
      return false;
    }
  }, [allStudents, fetchRoster]);

  const showTooltip = useCallback((element) => {
    const text = element.getAttribute('data-tooltip');
    if (!text) return;
    const rect = element.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
    setTooltip({
      text,
      left: rect.left + scrollLeft + rect.width / 2,
      top: rect.bottom + scrollTop + 8,
    });
  }, []);
  const hideTooltip = useCallback(() => setTooltip(null), []);

  const showStatusHelp = useCallback(() => {
    showModal('📊 학생 마음 상태 기준 안내', STUDENT_STATUS_HELP_HTML, 'large');
  }, []);

  return {
    loading,
    rowsLoading,
    error,
    studentCount: allStudents.length,
    students: allStudents,
    rows,
    stats,
    sortOrder,
    onSearch,
    onSortChange,
    onToggleSortOrder,
    refetch: fetchRoster,
    addModalOpen, addModalTab, setAddModalTab, openAddModal, closeAddModal,
    submitIndividualStudent, submitBulkFile, bulkProgress, downloadTemplate, generateRandomPassword,
    editingStudent, openEditModal, closeEditModal, saveEdit,
    deleteStudent,
    tooltip, showTooltip, hideTooltip,
    showStatusHelp,
  };
}
