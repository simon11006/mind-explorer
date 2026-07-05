import React, { useState, useEffect, useRef } from 'react';
import { formatDate } from '../../app/legacy-utils-classic.js';
import { getLoginStatus, formatLastLogin, getLoginTooltip } from '../../data/teacher-login-status.js';
import { getSecurityQuestionText } from '../../data/teacher-management-repository.js';
import { useTeacherManagementData } from './useTeacherManagementData.js';

const SECURITY_QUESTIONS = [
  { value: 'pet', label: '어린 시절 기르던 애완동물의 이름은?' },
  { value: 'school', label: '출신 초등학교의 이름은?' },
  { value: 'teacher', label: '가장 기억에 남는 선생님의 성함은?' },
  { value: 'friend', label: '가장 친한 친구의 이름은?' },
  { value: 'food', label: '가장 좋아하는 음식은?' },
  { value: 'place', label: '가장 기억에 남는 여행지는?' },
];

function SecurityQuestionOptions() {
  return (
    <>
      <option value="">보안질문을 선택하세요</option>
      {SECURITY_QUESTIONS.map((q) => (
        <option key={q.value} value={q.value}>{q.label}</option>
      ))}
    </>
  );
}

function SortIcon({ sort, columnKey }) {
  if (sort?.key !== columnKey) return <i className="bx bx-sort-alt-2 sort-icon" />;
  return <i className={sort.dir === 'asc' ? 'bx bx-sort-up sort-icon sort-active' : 'bx bx-sort-down sort-icon sort-active'} />;
}

function NeisContainer({ prefix, active, currentSchool }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!active || !ref.current) return;
    window[`_neisData_${prefix}`] = null;
    if (typeof window._buildNeisSearchUI === 'function') {
      ref.current.innerHTML = window._buildNeisSearchUI(prefix, currentSchool || '');
    }
  }, [active, prefix, currentSchool]);
  return <div id={`${prefix}-neis-container`} ref={ref} style={{ marginTop: '6px' }} />;
}

function TeacherRow({ teacher, index, onOpenEditModal, onOpenDeleteModal }) {
  return (
    <tr className="teacher-row" data-teacher-id={teacher.id}>
      <td>{index + 1}</td>
      <td>
        <div className="teacher-info">
          <span className="teacher-name">{teacher.name || '이름없음'}</span>
          <small className="teacher-id">{teacher.id}</small>
        </div>
      </td>
      <td>{teacher.school || '미지정'}</td>
      <td>{teacher.grade ? `${teacher.grade}학년` : '-'}</td>
      <td>{teacher.class ? `${teacher.class}반` : '-'}</td>
      <td>
        {teacher.studentCount !== null && teacher.studentCount !== undefined
          ? <span className="student-count-badge">{teacher.studentCount}명</span>
          : <span style={{ color: '#bbb' }}>-</span>}
      </td>
      <td>{teacher.email ? <span style={{ fontSize: '0.85em' }}>{teacher.email}</span> : <span style={{ color: '#bbb' }}>-</span>}</td>
      <td>
        <div className="security-info">
          {teacher.securityQuestion
            ? <><span className="security-icon">🔒</span><span>{getSecurityQuestionText(teacher.securityQuestion)}</span></>
            : <span style={{ color: '#ef4444' }}>미설정</span>}
        </div>
      </td>
      <td>{formatDate(teacher.createdAt)}</td>
      <td>
        <div className="last-login-info">
          <span className={`login-badge ${getLoginStatus(teacher.lastLogin)}`} title={getLoginTooltip(teacher.lastLogin, formatDate)}>
            {formatLastLogin(teacher.lastLogin, formatDate)}
          </span>
        </div>
      </td>
      <td>
        <div className="action-buttons">
          <button type="button" className="btn-edit" title="수정" onClick={() => onOpenEditModal(teacher.docId)}>✏️</button>
          <button type="button" className="btn-delete" title="삭제" onClick={() => onOpenDeleteModal(teacher.docId)}>🗑️</button>
        </div>
      </td>
    </tr>
  );
}

export function TeacherManagementView({
  accessDenied = false,
  teachers = [],
  filteredTeachers = [],
  stats = { schoolCount: 0, recentActiveCount: 0, newTeacherCount: 0, inactiveTeacherCount: 0 },
  schools = [],
  search = '',
  onSearchChange = () => {},
  schoolFilter = 'all',
  onSchoolFilterChange = () => {},
  sort = { key: '', dir: 'asc' },
  onSort = (key) => window.sortTeacherTable?.(key),
  addModalOpen = false,
  onOpenAddModal = () => window.openAddTeacherModal?.(),
  onCloseAddModal = () => window.closeAddTeacherModal?.(),
  onSubmitAddTeacher = () => {},
  editModalOpen = false,
  editingTeacher = null,
  onOpenEditModal = (docId) => window.openEditTeacherModal?.(docId),
  onCloseEditModal = () => window.closeEditTeacherModal?.(),
  onSubmitEditTeacher = () => {},
  onDeleteCurrentTeacher = () => window.deleteCurrentTeacher?.(),
  onChangePassword = () => window.changeTeacherPassword?.(),
  onResetPassword = () => window.resetSelectedTeacherPassword?.(),
  onOpenDeleteModal = (docId) => window.openDeleteTeacherModal?.(docId),
  deleteModalOpen = false,
  deletingTeacher = null,
  onCloseDeleteModal = () => window.closeDeleteModal?.(),
  onConfirmDeleteTeacher = () => window.confirmDeleteTeacher?.(),
  isAdminMode = true,
}) {
  const [editTab, setEditTab] = useState('basic-info');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    if (editModalOpen) {
      setEditTab('basic-info');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [editModalOpen, editingTeacher]);

  if (accessDenied) {
    return (
      <div className="access-denied">
        <i className="bx bx-lock" />
        <h3>접근 권한이 없습니다</h3>
        <p>교사 관리 기능은 관리자만 사용할 수 있습니다.</p>
      </div>
    );
  }

  return (
    <div id="t-management">
      <div className="teacher-management-container" id="teacher-management-container">
        <div className="analysis-header">
          <div className="header-content">
            <div className="title-section">
              <h2 className="page-title">
                <i className="bx bx-user-check" /> 교사 관리
              </h2>
              <p className="page-subtitle">전체 교사 계정 현황을 관리하고 신규 교사를 등록해보세요</p>
            </div>
            <div className="header-actions">
              <div className="search-container">
                <input
                  type="text"
                  id="teacher-search"
                  placeholder="교사명 또는 학교명 검색"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                />
                <button className="search-btn" type="button">🔍</button>
              </div>
              <div className="filter-container">
                <select id="school-filter" value={schoolFilter} onChange={(e) => onSchoolFilterChange(e.target.value)}>
                  <option value="all">전체 학교</option>
                  {schools.map((school) => <option key={school} value={school}>{school}</option>)}
                </select>
              </div>
              <button className="btn btn-primary" id="add-teacher-btn" type="button" onClick={onOpenAddModal}>
                <i className="bx bx-plus" /> 교사 추가
              </button>
            </div>
          </div>
        </div>

        <div className="tab-main-content">
          <div className="teacher-stats-cards">
            <div className="stat-card">
              <div className="stat-icon"><i className="bx bxs-school" /></div>
              <div className="stat-info">
                <p className="stat-label">총 학교 수</p>
                <h4 className="stat-number" id="school-count">{stats.schoolCount}</h4>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon"><i className="bx bxs-time" /></div>
              <div className="stat-info">
                <p className="stat-label">최근 7일 활동</p>
                <h4 className="stat-number" id="recent-active-count">{stats.recentActiveCount}</h4>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon"><i className="bx bxs-calendar-plus" /></div>
              <div className="stat-info">
                <p className="stat-label">이번 달 신규</p>
                <h4 className="stat-number" id="new-teacher-count">{stats.newTeacherCount}</h4>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon"><i className="bx bxs-user-minus" /></div>
              <div className="stat-info">
                <p className="stat-label">30일 이상 미접속</p>
                <h4 className="stat-number" id="inactive-teacher-count">{stats.inactiveTeacherCount}</h4>
              </div>
            </div>
          </div>

          <div className="teacher-table-container">
            <div className="table-header">
              <p>총 <strong id="teacher-total-count">{filteredTeachers.length}</strong>명의 교사</p>
            </div>
            <table className="teacher-table">
              <thead>
                <tr>
                  <th>순번</th>
                  <th className="sortable-th" data-sort-key="name" onClick={() => onSort('name')}>교사명 <SortIcon sort={sort} columnKey="name" /></th>
                  <th className="sortable-th" data-sort-key="school" onClick={() => onSort('school')}>소속 학교 <SortIcon sort={sort} columnKey="school" /></th>
                  <th className="sortable-th" data-sort-key="grade" onClick={() => onSort('grade')}>담당 학년 <SortIcon sort={sort} columnKey="grade" /></th>
                  <th className="sortable-th" data-sort-key="class" onClick={() => onSort('class')}>담당 학급 <SortIcon sort={sort} columnKey="class" /></th>
                  <th className="sortable-th" data-sort-key="studentCount" onClick={() => onSort('studentCount')}>학생 수 <SortIcon sort={sort} columnKey="studentCount" /></th>
                  <th>이메일</th>
                  <th>보안질문</th>
                  <th className="sortable-th" data-sort-key="createdAt" onClick={() => onSort('createdAt')}>가입일 <SortIcon sort={sort} columnKey="createdAt" /></th>
                  <th className="sortable-th" data-sort-key="lastLogin" onClick={() => onSort('lastLogin')}>최근 로그인 <SortIcon sort={sort} columnKey="lastLogin" /></th>
                  <th>관리</th>
                </tr>
              </thead>
              <tbody id="teacher-table-body">
                {filteredTeachers.length === 0 ? (
                  <tr className="no-data-row"><td colSpan="11">등록된 교사가 없습니다.</td></tr>
                ) : (
                  filteredTeachers.map((teacher, index) => (
                    <TeacherRow
                      key={teacher.docId}
                      teacher={teacher}
                      index={index}
                      onOpenEditModal={onOpenEditModal}
                      onOpenDeleteModal={onOpenDeleteModal}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 교사 추가 모달 */}
        <div id="teacher-add-modal" className="modal" style={{ display: addModalOpen ? 'block' : 'none' }}>
          <div className="modal-content">
            <div className="modal-header">
              <h3>교사 추가</h3>
              <span className="close" onClick={onCloseAddModal}>&times;</span>
            </div>
            <div className="modal-body">
              <form id="teacher-add-form" onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                onSubmitAddTeacher({
                  name: (fd.get('name') || '').trim(),
                  id: (fd.get('id') || '').trim(),
                  email: (fd.get('email') || '').trim(),
                  password: (fd.get('password') || '').trim(),
                  school: (fd.get('school') || '').trim(),
                  grade: (fd.get('grade') || '').trim() || null,
                  class: (fd.get('class') || '').trim() || null,
                  securityQuestion: fd.get('securityQuestion') || '',
                  securityAnswer: (fd.get('securityAnswer') || '').trim(),
                  notes: (fd.get('notes') || '').trim(),
                });
              }}>
                <div className="form-group">
                  <label htmlFor="add-teacher-name">이름</label>
                  <input type="text" id="add-teacher-name" name="name" required />
                </div>
                <div className="form-group">
                  <label htmlFor="add-teacher-id">아이디</label>
                  <input type="text" id="add-teacher-id" name="id" required />
                </div>
                <div className="form-group">
                  <label htmlFor="add-teacher-email">이메일</label>
                  <input type="email" id="add-teacher-email" name="email" placeholder="example@school.kr" />
                </div>
                <div className="form-group">
                  <label htmlFor="add-teacher-password">비밀번호</label>
                  <input type="password" id="add-teacher-password" name="password" required />
                </div>
                <div className="form-group">
                  <label htmlFor="add-teacher-school">소속 학교</label>
                  <input type="text" id="add-teacher-school" name="school" required placeholder="직접 입력 또는 아래 NEIS 검색" />
                  <NeisContainer prefix="add-teacher" active={addModalOpen} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="add-teacher-grade">담당 학년</label>
                    <input type="number" id="add-teacher-grade" name="grade" min="3" max="6" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="add-teacher-class">담당 학급</label>
                    <input type="number" id="add-teacher-class" name="class" min="1" max="20" />
                  </div>
                </div>
                <div className="form-group security-question-group">
                  <label htmlFor="add-teacher-security-question">보안질문</label>
                  <select id="add-teacher-security-question" name="securityQuestion">
                    <SecurityQuestionOptions />
                  </select>
                  <label htmlFor="add-teacher-security-answer" style={{ marginTop: '1rem' }}>보안질문 답변</label>
                  <input type="text" id="add-teacher-security-answer" name="securityAnswer" />
                  <p className="form-hint">아이디/비밀번호 찾기 시 사용됩니다.</p>
                </div>
                <div className="form-group">
                  <label htmlFor="add-teacher-notes">메모</label>
                  <textarea id="add-teacher-notes" name="notes" rows="2" />
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-secondary" onClick={onCloseAddModal}>취소</button>
                  <button type="submit" className="btn-primary">저장</button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* 교사 수정 모달 */}
        <div id="teacher-edit-modal" className="modal" style={{ display: editModalOpen ? 'block' : 'none' }}>
          <div className="modal-content edit-modal">
            <div className="modal-header">
              <h3>교사 정보 수정</h3>
              <span className="close" onClick={onCloseEditModal}>&times;</span>
            </div>
            <div className="modal-body">
              <div className="edit-tabs">
                <button
                  type="button"
                  className={`edit-tab-btn${editTab === 'basic-info' ? ' active' : ''}`}
                  data-tab="basic-info"
                  onClick={() => setEditTab('basic-info')}
                >기본 정보</button>
                <button
                  type="button"
                  className={`edit-tab-btn${editTab === 'password-manage' ? ' active' : ''}`}
                  data-tab="password-manage"
                  onClick={() => setEditTab('password-manage')}
                >비밀번호 관리</button>
              </div>

              <div className={`edit-tab-content${editTab === 'basic-info' ? ' active' : ''}`} id="basic-info">
                <form id="teacher-edit-form" onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.target);
                  onSubmitEditTeacher({
                    name: (fd.get('name') || '').trim(),
                    id: (fd.get('id') || '').trim(),
                    email: (fd.get('email') || '').trim(),
                    school: (fd.get('school') || '').trim(),
                    grade: (fd.get('grade') || '').trim() || null,
                    class: (fd.get('class') || '').trim() || null,
                    securityQuestion: fd.get('securityQuestion') || '',
                    securityAnswer: (fd.get('securityAnswer') || '').trim(),
                    notes: (fd.get('notes') || '').trim(),
                  });
                }}>
                  <div className="form-row three-columns">
                    <div className="form-group">
                      <label htmlFor="edit-teacher-name">이름</label>
                      <input type="text" id="edit-teacher-name" name="name" required defaultValue={editingTeacher?.name || ''} key={`name-${editingTeacher?.docId}`} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="edit-teacher-id">아이디</label>
                      <input type="text" id="edit-teacher-id" name="id" required defaultValue={editingTeacher?.id || ''} key={`id-${editingTeacher?.docId}`} />
                      <p className="form-hint" style={{ color: '#e74c3c', fontSize: '0.8em' }}>
                        ⚠️ 아이디 변경 시 학생 데이터 연결이 자동으로 업데이트됩니다.
                      </p>
                    </div>
                    <div className="form-group">
                      <label htmlFor="edit-teacher-email">이메일</label>
                      <input type="email" id="edit-teacher-email" name="email" placeholder="example@school.kr" defaultValue={editingTeacher?.email || ''} key={`email-${editingTeacher?.docId}`} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label htmlFor="edit-teacher-school">소속 학교</label>
                    <input
                      type="text" id="edit-teacher-school" name="school" required
                      placeholder="직접 입력 또는 아래 NEIS 검색"
                      defaultValue={editingTeacher?.school || ''}
                      key={`school-${editingTeacher?.docId}`}
                      readOnly={!isAdminMode}
                    />
                    {isAdminMode && <NeisContainer prefix="edit-teacher" active={editModalOpen} currentSchool={editingTeacher?.school} />}
                  </div>
                  <div className="form-row three-columns">
                    <div className="form-group">
                      <label htmlFor="edit-teacher-grade">담당 학년</label>
                      <input type="number" id="edit-teacher-grade" name="grade" min="3" max="6" defaultValue={editingTeacher?.grade || ''} key={`grade-${editingTeacher?.docId}`} disabled={!isAdminMode} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="edit-teacher-class">담당 학급</label>
                      <input type="number" id="edit-teacher-class" name="class" min="1" max="20" defaultValue={editingTeacher?.class || ''} key={`class-${editingTeacher?.docId}`} readOnly={!isAdminMode} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="edit-teacher-login-info">최근 로그인</label>
                      <div id="edit-teacher-login-info" className="login-info-display compact">
                        {editingTeacher ? (
                          <span className={`login-badge ${getLoginStatus(editingTeacher.lastLogin)}`} title={getLoginTooltip(editingTeacher.lastLogin, formatDate)}>
                            {formatLastLogin(editingTeacher.lastLogin, formatDate)}
                          </span>
                        ) : (
                          <span className="login-status-text">로딩 중...</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="form-group">
                    <label htmlFor="edit-teacher-security-question">보안질문</label>
                    <select id="edit-teacher-security-question" name="securityQuestion" defaultValue={editingTeacher?.securityQuestion || ''} key={`sq-${editingTeacher?.docId}`}>
                      <SecurityQuestionOptions />
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="edit-teacher-security-answer">보안질문 답변</label>
                    <input type="text" id="edit-teacher-security-answer" name="securityAnswer" placeholder="답변을 입력하세요" defaultValue={editingTeacher?.securityAnswer || ''} key={`sa-${editingTeacher?.docId}`} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="edit-teacher-notes">메모</label>
                    <textarea id="edit-teacher-notes" name="notes" rows="1" placeholder="필요시 메모를 입력하세요" defaultValue={editingTeacher?.notes || ''} key={`notes-${editingTeacher?.docId}`} />
                  </div>
                  <div className="modal-footer">
                    <div className="footer-left">
                      <button type="button" className="btn-danger" onClick={onDeleteCurrentTeacher}>
                        <i className="bx bx-trash" /> 교사 삭제
                      </button>
                    </div>
                    <div className="footer-right">
                      <button type="button" className="btn-secondary" onClick={onCloseEditModal}>취소</button>
                      <button type="submit" className="btn-primary">정보 저장</button>
                    </div>
                  </div>
                </form>
              </div>

              <div className={`edit-tab-content${editTab === 'password-manage' ? ' active' : ''}`} id="password-manage">
                <div className="password-section">
                  <h4><i className="bx bx-lock-alt" /> 비밀번호 변경</h4>
                  <form id="password-change-form" onSubmit={(e) => e.preventDefault()}>
                    <div className="form-row three-columns">
                      <div className="form-group">
                        <label htmlFor="new-password">새 비밀번호</label>
                        <input type="password" id="new-password" placeholder="새로운 비밀번호를 입력하세요" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label htmlFor="confirm-password">비밀번호 확인</label>
                        <input type="password" id="confirm-password" placeholder="새 비밀번호를 한번 더 입력하세요" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label>&nbsp;</label>
                        <button
                          type="button" className="btn-primary password-btn compact"
                          onClick={async () => {
                            const ok = await onChangePassword(newPassword, confirmPassword);
                            if (ok) { setNewPassword(''); setConfirmPassword(''); }
                          }}
                        >
                          <i className="bx bx-save" /> 비밀번호 변경
                        </button>
                      </div>
                    </div>
                  </form>
                </div>

                <div className="password-divider" />

                <div className="password-section">
                  <h4><i className="bx bx-refresh" /> 비밀번호 초기화</h4>
                  <div className="reset-info">
                    <p className="reset-description">비밀번호를 기본값(1234)으로 초기화합니다.</p>
                    <p className="reset-warning">교사에게 새 비밀번호를 안내하고, 로그인 후 즉시 변경하도록 안내해주세요.</p>
                  </div>
                  <button type="button" className="btn-warning password-btn" onClick={onResetPassword}>
                    <i className="bx bx-key" /> 비밀번호 초기화 (1234)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 교사 삭제 확인 모달 */}
        <div id="delete-teacher-modal" className="modal" style={{ display: deleteModalOpen ? 'block' : 'none' }}>
          <div className="modal-content small">
            <div className="modal-header">
              <h3 className="modal-title-delete"><i className="bx bxs-trash" /> 교사 계정 삭제</h3>
              <span className="close" onClick={onCloseDeleteModal}>&times;</span>
            </div>
            <div className="modal-body">
              <div className="delete-warning">
                <div className="warning-icon">⚠️</div>
                <p>정말로 <strong id="delete-teacher-name">{deletingTeacher?.name || deletingTeacher?.id || ''}</strong> 교사 계정을 삭제하시겠습니까?</p>
                <p className="warning-text">이 작업은 되돌릴 수 없습니다.</p>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={onCloseDeleteModal}>취소</button>
              <button type="button" className="btn-danger" onClick={onConfirmDeleteTeacher}>삭제</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// 관리자 대시보드에서 마운트하는 완전 관리형 버전 — useTeacherManagementData가
// Firestore 로드/검색·정렬/모달 상태/CRUD를 전부 소유한다.
export function TeacherManagementViewManaged({ accessDenied = false, isAdminMode = true }) {
  const data = useTeacherManagementData({ isAdminMode });

  if (accessDenied) {
    return <TeacherManagementView accessDenied />;
  }

  return (
    <TeacherManagementView
      accessDenied={false}
      teachers={data.teachers}
      filteredTeachers={data.filteredTeachers}
      stats={data.stats}
      schools={data.schools}
      search={data.search}
      onSearchChange={data.setSearch}
      schoolFilter={data.schoolFilter}
      onSchoolFilterChange={data.setSchoolFilter}
      sort={data.sort}
      onSort={data.onSort}
      addModalOpen={data.addModalOpen}
      onOpenAddModal={data.openAddModal}
      onCloseAddModal={data.closeAddModal}
      onSubmitAddTeacher={data.saveNewTeacher}
      editModalOpen={data.editModalOpen}
      editingTeacher={data.editingTeacher}
      onOpenEditModal={data.openEditModal}
      onCloseEditModal={data.closeEditModal}
      onSubmitEditTeacher={data.saveTeacherEdit}
      onDeleteCurrentTeacher={data.deleteCurrentTeacher}
      onChangePassword={data.changeTeacherPassword}
      onResetPassword={data.resetSelectedTeacherPassword}
      onOpenDeleteModal={data.openDeleteModal}
      deleteModalOpen={data.deleteModalOpen}
      deletingTeacher={data.deletingTeacher}
      onCloseDeleteModal={data.closeDeleteModal}
      onConfirmDeleteTeacher={data.confirmDeleteTeacher}
      isAdminMode={isAdminMode}
    />
  );
}
