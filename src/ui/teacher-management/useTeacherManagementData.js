import { useState, useEffect, useCallback, useMemo } from 'react';
import { db, doc, collection, query, where, getDoc, getDocs, addDoc, updateDoc, writeBatch } from '../../app/firebase.js';
import { createTeacher, updateTeacherById } from '../../data/teacher-settings-repository.js';
import {
  computeTeacherStats,
  filterTeachers,
  sortTeachers,
  nextSortState,
  loadTeachersWithStudentCounts,
  saveNewTeacherRecord,
  saveTeacherEditRecord,
  changeTeacherPasswordRecord,
  resetTeacherPasswordRecord,
  previewTeacherDelete,
  executeTeacherDeleteCascade,
  formatDeleteSummaryMessage,
  buildIdChangeConfirmMessage,
} from '../../data/teacher-management-repository.js';

const fsDeps = { db, doc, collection, query, where, getDoc, getDocs, addDoc, updateDoc, writeBatch, createTeacher, updateTeacherById };

function notify(message, type = 'info') {
  if (typeof window !== 'undefined' && typeof window.showNotification === 'function') {
    window.showNotification(message, type);
  }
}

function readNeisData(prefix) {
  return (typeof window !== 'undefined' && window[`_neisData_${prefix}`]) || null;
}

// 관리자 전용 교사 관리(추가/수정/삭제/검색/정렬/통계). teacher/t-teacher-management.js를
// 그대로 이전 — Firestore/캐스케이드 로직은 src/data/teacher-management-repository.js에 위임.
export function useTeacherManagementData({ isAdminMode } = {}) {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [schoolFilter, setSchoolFilter] = useState('all');
  const [sort, setSort] = useState({ key: '', dir: 'asc' });

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [deletingTeacher, setDeletingTeacher] = useState(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    try {
      const list = await loadTeachersWithStudentCounts(fsDeps);
      setTeachers(list);
    } catch (error) {
      console.error('교사 데이터 로딩 실패:', error);
      notify('교사 데이터를 불러오는데 실패했습니다.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const schools = useMemo(
    () => [...new Set(teachers.map((t) => t.school).filter(Boolean))].sort(),
    [teachers]
  );

  // 관리자 대시보드에서 선택한 학교가 있으면 자동 필터(원본 updateSchoolFilter() 동작 재현).
  useEffect(() => {
    const adminSchool = (window.TeacherDashboard && window.TeacherDashboard.isAdminMode
      && window.TeacherDashboard.filters && window.TeacherDashboard.filters.school)
      ? window.TeacherDashboard.filters.school : '';
    if (adminSchool && schools.includes(adminSchool)) {
      setSchoolFilter(adminSchool);
    }
  }, [schools]);

  const filteredTeachers = useMemo(() => {
    const filtered = filterTeachers(teachers, { search, school: schoolFilter });
    return sort.key ? sortTeachers(filtered, sort.key, sort.dir) : filtered;
  }, [teachers, search, schoolFilter, sort]);

  const stats = useMemo(() => computeTeacherStats(teachers), [teachers]);

  const onSort = useCallback((key) => {
    setSort((prev) => nextSortState(prev.key, prev.dir, key));
  }, []);

  const openAddModal = useCallback(() => setAddModalOpen(true), []);
  const closeAddModal = useCallback(() => setAddModalOpen(false), []);

  const openEditModal = useCallback((docId) => {
    const teacher = teachers.find((t) => t.docId === docId);
    if (!teacher) return;
    setEditingTeacher(teacher);
    setEditModalOpen(true);
  }, [teachers]);
  const closeEditModal = useCallback(() => {
    setEditModalOpen(false);
    setEditingTeacher(null);
  }, []);

  const openDeleteModal = useCallback((docId) => {
    const teacher = teachers.find((t) => t.docId === docId);
    if (!teacher) return;
    setDeletingTeacher(teacher);
    setDeleteModalOpen(true);
  }, [teachers]);
  const deleteCurrentTeacher = useCallback(() => {
    if (!editingTeacher) return;
    setDeletingTeacher(editingTeacher);
    setDeleteModalOpen(true);
  }, [editingTeacher]);
  const closeDeleteModal = useCallback(() => {
    setDeleteModalOpen(false);
    setDeletingTeacher(null);
  }, []);

  const saveNewTeacher = useCallback(async (formData) => {
    if (!formData.name || !formData.id || !formData.password || !formData.school) {
      notify('필수 항목을 모두 입력해주세요.', 'error');
      return false;
    }
    try {
      const neisData = readNeisData('add-teacher');
      await saveNewTeacherRecord(
        { ...formData, status: 'active', isTeacher: true, createdAt: new Date().toISOString() },
        neisData,
        { ...fsDeps, saveSchoolSettingsCache: window._saveSchoolSettingsCache }
      );
      notify('새 교사가 추가되었습니다.', 'success');
      closeAddModal();
      await refetch();
      if (typeof window.loadAdminSchoolOptions === 'function') {
        try { await window.loadAdminSchoolOptions(); } catch (e) { console.log('관리자 필터 업데이트 건너뜀:', e); }
      }
      return true;
    } catch (error) {
      console.error('교사 추가 실패:', error);
      notify(error.message || '교사 추가에 실패했습니다.', 'error');
      return false;
    }
  }, [refetch, closeAddModal]);

  const saveTeacherEdit = useCallback(async (formData) => {
    if (!editingTeacher) return false;
    if (!formData.name || !formData.school || !formData.id) {
      notify('필수 항목을 모두 입력해주세요.', 'error');
      return false;
    }

    const idChanged = editingTeacher.id !== formData.id;
    if (idChanged) {
      const existingTeacher = teachers.find((t) => t.id === formData.id && t.docId !== editingTeacher.docId);
      if (existingTeacher) {
        notify(`아이디 '${formData.id}'는 이미 사용 중입니다. 다른 아이디를 입력해주세요.`, 'error');
        return false;
      }
      if (!window.confirm(buildIdChangeConfirmMessage(editingTeacher.id, formData.id))) {
        return false;
      }
    }

    try {
      const neisData = readNeisData('edit-teacher');
      const result = await saveTeacherEditRecord(
        editingTeacher, formData, neisData,
        { ...fsDeps, saveSchoolSettingsCache: window._saveSchoolSettingsCache }
      );

      try {
        const currentUserStr = localStorage.getItem('currentUser');
        if (currentUserStr) {
          const currentUser = JSON.parse(currentUserStr);
          if (currentUser.userType === 'teacher' && (currentUser.id === editingTeacher.id || currentUser.id === result.oldId)) {
            const updatedUser = { ...currentUser, ...formData };
            localStorage.setItem('currentUser', JSON.stringify(updatedUser));
            if (window.AppState?.currentUser) {
              window.AppState.currentUser = updatedUser;
            }
          }
        }
      } catch (localStorageError) {
        console.warn('로컬스토리지 업데이트 실패:', localStorageError);
      }

      if (result.studentUpdateCount > 0) {
        notify(`교사 정보와 함께 ${result.studentUpdateCount}명 학생의 학급 정보가 업데이트되었습니다!`, 'success');
      } else {
        let successMessage = '교사 정보가 수정되었습니다.';
        if (idChanged) successMessage += `\n아이디가 '${result.oldId}'에서 '${result.newId}'로 변경되었습니다.`;
        notify(successMessage, 'success');
      }

      closeEditModal();
      await refetch();
      if (result.schoolChanged && typeof window.loadAdminSchoolOptions === 'function') {
        try { await window.loadAdminSchoolOptions(); } catch (e) { console.log('관리자 필터 업데이트 건너뜀:', e); }
      }
      return true;
    } catch (error) {
      console.error('교사 정보 수정 실패:', error);
      notify(error.userMessage || error.message || '교사 정보 수정에 실패했습니다.', 'error');
      return false;
    }
  }, [editingTeacher, teachers, refetch, closeEditModal]);

  const changeTeacherPassword = useCallback(async (newPassword, confirmPassword) => {
    if (!editingTeacher) return false;
    if (!newPassword || !confirmPassword) {
      notify('새 비밀번호를 입력해주세요.', 'error');
      return false;
    }
    if (newPassword !== confirmPassword) {
      notify('비밀번호가 일치하지 않습니다.', 'error');
      return false;
    }
    if (newPassword.length < 4) {
      notify('비밀번호는 최소 4자 이상이어야 합니다.', 'error');
      return false;
    }
    try {
      await changeTeacherPasswordRecord(editingTeacher.docId, newPassword, fsDeps);
      notify(`${editingTeacher.name} 교사의 비밀번호가 변경되었습니다.`, 'success');
      return true;
    } catch (error) {
      console.error('비밀번호 변경 실패:', error);
      notify('비밀번호 변경에 실패했습니다.', 'error');
      return false;
    }
  }, [editingTeacher]);

  const resetSelectedTeacherPassword = useCallback(async () => {
    if (!editingTeacher) return false;
    if (!window.confirm(`${editingTeacher.name} 교사의 비밀번호를 '1234'로 초기화하시겠습니까?`)) {
      return false;
    }
    try {
      await resetTeacherPasswordRecord(editingTeacher.docId, fsDeps);
      notify(`${editingTeacher.name} 교사의 비밀번호가 '1234'로 초기화되었습니다.`, 'success');
      return true;
    } catch (error) {
      console.error('비밀번호 초기화 실패:', error);
      notify('비밀번호 초기화에 실패했습니다.', 'error');
      return false;
    }
  }, [editingTeacher]);

  const confirmDeleteTeacher = useCallback(async () => {
    if (!deletingTeacher) return false;
    try {
      const { targetStudents, confirmMessage } = await previewTeacherDelete(deletingTeacher, fsDeps);
      if (!window.confirm(confirmMessage)) return false;

      notify('교사 계정과 관련 데이터를 삭제하고 있습니다...', 'info');
      const counts = await executeTeacherDeleteCascade(deletingTeacher, targetStudents, fsDeps);
      console.log('교사 삭제 완료:', counts);
      notify(formatDeleteSummaryMessage(deletingTeacher, counts), 'success');

      closeDeleteModal();
      closeEditModal();
      await refetch();
      if (typeof window.loadAdminSchoolOptions === 'function') {
        try { await window.loadAdminSchoolOptions(); } catch (e) { console.log('관리자 필터 업데이트 건너뜀:', e); }
      }
      return true;
    } catch (error) {
      console.error('교사 삭제 실패:', error);
      notify('교사 계정 삭제에 실패했습니다.', 'error');
      return false;
    }
  }, [deletingTeacher, refetch, closeDeleteModal, closeEditModal]);

  return {
    loading,
    teachers,
    filteredTeachers,
    stats,
    schools,
    search, setSearch,
    schoolFilter, setSchoolFilter,
    sort, onSort,
    addModalOpen, openAddModal, closeAddModal,
    editModalOpen, editingTeacher, openEditModal, closeEditModal,
    deleteModalOpen, deletingTeacher, openDeleteModal, closeDeleteModal, deleteCurrentTeacher,
    saveNewTeacher,
    saveTeacherEdit,
    changeTeacherPassword,
    resetSelectedTeacherPassword,
    confirmDeleteTeacher,
    isAdminMode,
  };
}
