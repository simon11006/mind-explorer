import React from 'react';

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

export function TeacherManagementView({
  accessDenied = false,
  onSort = (key) => window.sortTeacherTable?.(key),
  onCloseAddModal = () => window.closeAddTeacherModal?.(),
  onCloseEditModal = () => window.closeEditTeacherModal?.(),
  onDeleteCurrentTeacher = () => window.deleteCurrentTeacher?.(),
  onChangePassword = () => window.changeTeacherPassword?.(),
  onResetPassword = () => window.resetSelectedTeacherPassword?.(),
  onCloseDeleteModal = () => window.closeDeleteModal?.(),
  onConfirmDeleteTeacher = () => window.confirmDeleteTeacher?.(),
}) {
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
                <input type="text" id="teacher-search" placeholder="교사명 또는 학교명 검색" />
                <button className="search-btn" type="button">🔍</button>
              </div>
              <div className="filter-container">
                <select id="school-filter">
                  <option value="all">전체 학교</option>
                </select>
              </div>
              <button className="btn btn-primary" id="add-teacher-btn">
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
                <h4 className="stat-number" id="school-count">0</h4>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon"><i className="bx bxs-time" /></div>
              <div className="stat-info">
                <p className="stat-label">최근 7일 활동</p>
                <h4 className="stat-number" id="recent-active-count">0</h4>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon"><i className="bx bxs-calendar-plus" /></div>
              <div className="stat-info">
                <p className="stat-label">이번 달 신규</p>
                <h4 className="stat-number" id="new-teacher-count">0</h4>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon"><i className="bx bxs-user-minus" /></div>
              <div className="stat-info">
                <p className="stat-label">30일 이상 미접속</p>
                <h4 className="stat-number" id="inactive-teacher-count">0</h4>
              </div>
            </div>
          </div>

          <div className="teacher-table-container">
            <div className="table-header">
              <p>총 <strong id="teacher-total-count">0</strong>명의 교사</p>
            </div>
            <table className="teacher-table">
              <thead>
                <tr>
                  <th>순번</th>
                  <th className="sortable-th" data-sort-key="name" onClick={() => onSort('name')}>교사명 <i className="bx bx-sort-alt-2 sort-icon" /></th>
                  <th className="sortable-th" data-sort-key="school" onClick={() => onSort('school')}>소속 학교 <i className="bx bx-sort-alt-2 sort-icon" /></th>
                  <th className="sortable-th" data-sort-key="grade" onClick={() => onSort('grade')}>담당 학년 <i className="bx bx-sort-alt-2 sort-icon" /></th>
                  <th className="sortable-th" data-sort-key="class" onClick={() => onSort('class')}>담당 학급 <i className="bx bx-sort-alt-2 sort-icon" /></th>
                  <th className="sortable-th" data-sort-key="studentCount" onClick={() => onSort('studentCount')}>학생 수 <i className="bx bx-sort-alt-2 sort-icon" /></th>
                  <th>이메일</th>
                  <th>보안질문</th>
                  <th className="sortable-th" data-sort-key="createdAt" onClick={() => onSort('createdAt')}>가입일 <i className="bx bx-sort-alt-2 sort-icon" /></th>
                  <th className="sortable-th" data-sort-key="lastLogin" onClick={() => onSort('lastLogin')}>최근 로그인 <i className="bx bx-sort-alt-2 sort-icon" /></th>
                  <th>관리</th>
                </tr>
              </thead>
              <tbody id="teacher-table-body" />
            </table>
          </div>
        </div>

        {/* 교사 추가 모달 */}
        <div id="teacher-add-modal" className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3>교사 추가</h3>
              <span className="close" onClick={onCloseAddModal}>&times;</span>
            </div>
            <div className="modal-body">
              <form id="teacher-add-form">
                <div className="form-group">
                  <label htmlFor="add-teacher-name">이름</label>
                  <input type="text" id="add-teacher-name" required />
                </div>
                <div className="form-group">
                  <label htmlFor="add-teacher-id">아이디</label>
                  <input type="text" id="add-teacher-id" required />
                </div>
                <div className="form-group">
                  <label htmlFor="add-teacher-email">이메일</label>
                  <input type="email" id="add-teacher-email" placeholder="example@school.kr" />
                </div>
                <div className="form-group">
                  <label htmlFor="add-teacher-password">비밀번호</label>
                  <input type="password" id="add-teacher-password" required />
                </div>
                <div className="form-group">
                  <label htmlFor="add-teacher-school">소속 학교</label>
                  <input type="text" id="add-teacher-school" required placeholder="직접 입력 또는 아래 NEIS 검색" />
                  <div id="add-teacher-neis-container" style={{ marginTop: '6px' }} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="add-teacher-grade">담당 학년</label>
                    <input type="number" id="add-teacher-grade" min="3" max="6" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="add-teacher-class">담당 학급</label>
                    <input type="number" id="add-teacher-class" min="1" max="20" />
                  </div>
                </div>
                <div className="form-group security-question-group">
                  <label htmlFor="add-teacher-security-question">보안질문</label>
                  <select id="add-teacher-security-question">
                    <SecurityQuestionOptions />
                  </select>
                  <label htmlFor="add-teacher-security-answer" style={{ marginTop: '1rem' }}>보안질문 답변</label>
                  <input type="text" id="add-teacher-security-answer" />
                  <p className="form-hint">아이디/비밀번호 찾기 시 사용됩니다.</p>
                </div>
                <div className="form-group">
                  <label htmlFor="add-teacher-notes">메모</label>
                  <textarea id="add-teacher-notes" rows="2" />
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={onCloseAddModal}>취소</button>
              <button type="submit" className="btn-primary" form="teacher-add-form">저장</button>
            </div>
          </div>
        </div>

        {/* 교사 수정 모달 */}
        <div id="teacher-edit-modal" className="modal">
          <div className="modal-content edit-modal">
            <div className="modal-header">
              <h3>교사 정보 수정</h3>
              <span className="close" onClick={onCloseEditModal}>&times;</span>
            </div>
            <div className="modal-body">
              <div className="edit-tabs">
                <button className="edit-tab-btn active" data-tab="basic-info">기본 정보</button>
                <button className="edit-tab-btn" data-tab="password-manage">비밀번호 관리</button>
              </div>

              <div className="edit-tab-content active" id="basic-info">
                <form id="teacher-edit-form">
                  <div className="form-row three-columns">
                    <div className="form-group">
                      <label htmlFor="edit-teacher-name">이름</label>
                      <input type="text" id="edit-teacher-name" required />
                    </div>
                    <div className="form-group">
                      <label htmlFor="edit-teacher-id">아이디</label>
                      <input type="text" id="edit-teacher-id" required />
                      <p className="form-hint" style={{ color: '#e74c3c', fontSize: '0.8em' }}>
                        ⚠️ 아이디 변경 시 학생 데이터 연결이 자동으로 업데이트됩니다.
                      </p>
                    </div>
                    <div className="form-group">
                      <label htmlFor="edit-teacher-email">이메일</label>
                      <input type="email" id="edit-teacher-email" placeholder="example@school.kr" />
                    </div>
                  </div>
                  <div className="form-group">
                    <label htmlFor="edit-teacher-school">소속 학교</label>
                    <input type="text" id="edit-teacher-school" required placeholder="직접 입력 또는 아래 NEIS 검색" />
                    <div id="edit-teacher-neis-container" style={{ marginTop: '6px' }} />
                  </div>
                  <div className="form-row three-columns">
                    <div className="form-group">
                      <label htmlFor="edit-teacher-grade">담당 학년</label>
                      <input type="number" id="edit-teacher-grade" min="3" max="6" />
                    </div>
                    <div className="form-group">
                      <label htmlFor="edit-teacher-class">담당 학급</label>
                      <input type="number" id="edit-teacher-class" min="1" max="20" />
                    </div>
                    <div className="form-group">
                      <label htmlFor="edit-teacher-login-info">최근 로그인</label>
                      <div id="edit-teacher-login-info" className="login-info-display compact">
                        <span className="login-status-text">로딩 중...</span>
                      </div>
                    </div>
                  </div>
                  <div className="form-group">
                    <label htmlFor="edit-teacher-security-question">보안질문</label>
                    <select id="edit-teacher-security-question">
                      <SecurityQuestionOptions />
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="edit-teacher-security-answer">보안질문 답변</label>
                    <input type="text" id="edit-teacher-security-answer" placeholder="답변을 입력하세요" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="edit-teacher-notes">메모</label>
                    <textarea id="edit-teacher-notes" rows="1" placeholder="필요시 메모를 입력하세요" />
                  </div>
                </form>
              </div>

              <div className="edit-tab-content" id="password-manage">
                <div className="password-section">
                  <h4><i className="bx bx-lock-alt" /> 비밀번호 변경</h4>
                  <form id="password-change-form">
                    <div className="form-row three-columns">
                      <div className="form-group">
                        <label htmlFor="new-password">새 비밀번호</label>
                        <input type="password" id="new-password" placeholder="새로운 비밀번호를 입력하세요" />
                      </div>
                      <div className="form-group">
                        <label htmlFor="confirm-password">비밀번호 확인</label>
                        <input type="password" id="confirm-password" placeholder="새 비밀번호를 한번 더 입력하세요" />
                      </div>
                      <div className="form-group">
                        <label>&nbsp;</label>
                        <button type="button" className="btn-primary password-btn compact" onClick={onChangePassword}>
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
            <div className="modal-footer">
              <div className="footer-left">
                <button type="button" className="btn-danger" onClick={onDeleteCurrentTeacher}>
                  <i className="bx bx-trash" /> 교사 삭제
                </button>
              </div>
              <div className="footer-right">
                <button type="button" className="btn-secondary" onClick={onCloseEditModal}>취소</button>
                <button type="submit" className="btn-primary" form="teacher-edit-form">정보 저장</button>
              </div>
            </div>
          </div>
        </div>

        {/* 교사 삭제 확인 모달 */}
        <div id="delete-teacher-modal" className="modal">
          <div className="modal-content small">
            <div className="modal-header">
              <h3 className="modal-title-delete"><i className="bx bxs-trash" /> 교사 계정 삭제</h3>
              <span className="close" onClick={onCloseDeleteModal}>&times;</span>
            </div>
            <div className="modal-body">
              <div className="delete-warning">
                <div className="warning-icon">⚠️</div>
                <p>정말로 <strong id="delete-teacher-name" /> 교사 계정을 삭제하시겠습니까?</p>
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
