import React from 'react';
import { useTeacherStudentsData } from './useTeacherStudentsData.js';
import { AddStudentModal } from './AddStudentModal.jsx';
import { EditStudentModal } from './EditStudentModal.jsx';
import { StatusTooltip } from './StatusTooltip.jsx';
import './teacher-students.css';

function Header({ needsFilter = false, onShowBulkUpload = () => window.showBulkUploadModal?.() }) {
  return (
    <div className={`analysis-header${needsFilter ? '' : ' teacher-header-unified app-shell__teacher-header'}`}>
      <div className="header-content">
        <div className="title-section">
          <h2 className="page-title">
            <i className="bx bx-group" /> 학생 관리
          </h2>
          <p className="page-subtitle">우리 반 학생들의 정보를 관리하고 분석해보세요</p>
        </div>
      </div>
      <div className="header-actions">
        <button className="btn btn-secondary" type="button" onClick={onShowBulkUpload}>
          <i className="bx bx-upload" /> 학생 등록
        </button>
      </div>
    </div>
  );
}

function FilterRequired() {
  return (
    <div className="students-management" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <Header needsFilter />
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
        <div style={{ textAlign: 'center', background: '#f8f9fa', padding: '40px 60px', borderRadius: 12, border: '2px solid #e9ecef' }}>
          <div style={{ color: '#495057', fontSize: '1.4rem', fontWeight: 600, marginBottom: 8 }}>
            학교, 학년, 반을 선택해주세요
          </div>
          <div style={{ color: '#6c757d', fontSize: '1rem' }}>
            상단 필터에서 조건을 선택하시면 학생 목록이 표시됩니다
          </div>
        </div>
      </div>
    </div>
  );
}

function LoadingStat() {
  return <span style={{ fontSize: '0.9rem', color: '#999' }}>로딩중</span>;
}

function LoadingCell() {
  return <span style={{ fontSize: '0.8rem', color: '#999' }}>로딩중...</span>;
}

// teacher/t-students-main.js의 openTeacherTestReport() React 이전 — 검사결과 탭의
// selectedTest 메커니즘으로 분기 목록 없이 교사용 보고서를 바로 연다.
// 빗속의 사람·가족화 보고서는 탭 화면을 바꿔 열리므로, 닫으면 학생 관리로 돌아오게 한다.
function openTeacherTestReport(testType, testId) {
  if (testId && testType === 'pitr') {
    window.openPitrTeacherReport?.(testId, { returnTab: 'students' });
    return;
  }
  if (testId && testType === 'kfd') {
    window.openKfdTeacherReport?.(testId, { returnTab: 'students' });
    return;
  }
  if (!testId || typeof window.TeacherDashboard?.showTab !== 'function') {
    alert('교사용 보고서를 열 수 없습니다. 페이지를 새로고침 해주세요.');
    return;
  }
  window.selectedTest = { type: testType, id: testId };
  window.TeacherDashboard.showTab('tests');
}

function TestCell({ test }) {
  if (!test) return <span className="test-no-data">미실시</span>;
  if (!test.reportId) return <span className="test-date-short">{test.dateLabel}</span>;
  return (
    <span
      className="test-date-short test-date-link"
      role="button"
      tabIndex={0}
      title={test.title}
      onClick={() => openTeacherTestReport(test.testType, test.reportId)}
    >
      {test.dateLabel}
    </span>
  );
}

function RelationshipCell({ test, studentNumber }) {
  if (!test) return <span className="test-no-data">미실시</span>;
  return (
    <span
      className="test-date-short test-date-link"
      role="button"
      tabIndex={0}
      title="교우관계 교사용 보고서 열기"
      onClick={() => window.openRelationshipTeacherReport?.(studentNumber)}
    >
      {test.dateLabel}
    </span>
  );
}

const TEST_TITLES = {
  sct: 'SCT 교사용 보고서 바로 열기',
  htp: 'HTP 교사용 보고서 바로 열기',
  pitr: '빗속의 사람(PITR) 교사용 보고서 열기 (없으면 새로 생성)',
  kfd: '가족화(KFD) 교사용 보고서 열기 (없으면 새로 생성)',
  personality: '성격검사 교사용 보고서 바로 열기',
};

function StudentRow({ row, onShowTooltip, onHideTooltip, onShowStudentDetail, onEditStudent, onDeleteStudent }) {
  return (
    <tr className="student-row" data-student-id={row.id}>
      <td className="text-center">{row.number}</td>
      <td className="text-center student-name"><strong>{row.name}</strong></td>
      <td className="text-center">
        <span className={`gender-badge ${row.genderClass}`}>{row.genderLabel}</span>
      </td>
      <td className="text-center emotion-cell">
        {row.loading ? <LoadingCell /> : row.emotion ? (
          <span className={`emotion-badge emotion-${row.emotion.category}`}>
            {row.emotion.icon} {row.emotion.label}
          </span>
        ) : <span className="no-data">-</span>}
      </td>
      <td className="text-center">{row.loading ? <LoadingCell /> : (row.lastDateLabel || '기록 없음')}</td>
      <td className="text-center">{row.loading ? <LoadingCell /> : <span className="count-badge">{row.totalCount}회</span>}</td>
      {['sct', 'htp', 'pitr', 'kfd', 'personality'].map((type) => (
        <td className="text-center test-col" key={type}>
          {row.loading ? <LoadingCell /> : (
            <TestCell test={row.tests?.[type] ? { ...row.tests[type], testType: type, title: TEST_TITLES[type] } : null} />
          )}
        </td>
      ))}
      <td className="text-center test-col">
        {row.loading ? <LoadingCell /> : <RelationshipCell test={row.tests?.relationship} studentNumber={row.number} />}
      </td>
      <td className="text-center">
        {row.loading ? <LoadingCell /> : (
          <span
            className={`status-badge ${row.statusClass}`}
            data-tooltip={row.statusTooltip}
            style={{ cursor: 'help' }}
            onMouseEnter={(e) => onShowTooltip(e.currentTarget)}
            onMouseLeave={onHideTooltip}
          >
            {row.statusText}
          </span>
        )}
      </td>
      <td className="text-center actions">
        <button className="btn-action btn-view" type="button" title="학생 상세정보 보기" onClick={() => onShowStudentDetail(row.id)}>
          <i className="bx bx-user-detail" /><span>상세정보</span>
        </button>
        <button className="btn-action btn-edit" type="button" title="학생정보 수정" onClick={() => onEditStudent(row.id)}>
          <i className="bx bx-edit" /><span>수정</span>
        </button>
        <button className="btn-action btn-delete" type="button" title="학생 삭제" onClick={() => onDeleteStudent(row.id)}>
          <i className="bx bx-trash" /><span>삭제</span>
        </button>
      </td>
    </tr>
  );
}

function EmptyStudentsRow() {
  return (
    <tr className="students-empty-row">
      <td colSpan={14}>
        <div className="students-empty-state">
          <span className="students-empty-icon">👥</span>
          <p className="students-empty-title">등록된 학생이 없습니다</p>
          <p className="students-empty-sub">학생을 추가해보세요!</p>
        </div>
      </td>
    </tr>
  );
}

export function TeacherStudentsView({
  studentCount = 0,
  needsFilter = false,
  students = [],
  stats = null,
  sortOrder = 'asc',
  onShowBulkUpload = () => window.showBulkUploadModal?.(),
  onStudentSearch = (event) => window.handleStudentSearch?.(event),
  onSortChange = () => window.handleSortChange?.(),
  onToggleSortOrder = () => window.toggleSortOrder?.(),
  onShowStatusHelp = () => window.showStatusHelpModal?.(),
  onShowTooltip = (el) => window.showTooltip?.(el),
  onHideTooltip = () => window.hideTooltip?.(),
  onShowStudentDetail = (id) => window.showStudentDetailByIndex?.(id),
  onEditStudent = (id) => window.editStudent?.(id),
  onDeleteStudent = (id) => window.deleteStudent?.(id),
  tooltip = null,
  addModal = null,
  editModal = null,
}) {
  if (needsFilter) return <FilterRequired />;

  return (
    <div className="students-management" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <Header onShowBulkUpload={onShowBulkUpload} />

      <div className="search-filter-section">
        <div className="search-box">
          <i className="bx bx-search" />
          <input
            type="text"
            id="student-search"
            placeholder="이름 또는 번호로 검색"
            onKeyUp={onStudentSearch}
          />
        </div>
        <div className="filter-controls">
          <select id="sort-by" defaultValue="number" onChange={onSortChange}>
            <option value="number">번호순</option>
            <option value="name">이름순</option>
            <option value="lastActivity">최근 활동순</option>
            <option value="emotionCount">감정 기록순</option>
          </select>
          <button className="btn btn-icon" type="button" onClick={onToggleSortOrder} title="정렬 순서 변경">
            <i className={`bx ${sortOrder === 'asc' ? 'bx-sort-up' : 'bx-sort-down'}`} />
          </button>
        </div>
      </div>

      <div className="student-stats-cards">
        <div className="stat-card">
          <div className="stat-icon"><i className="bx bx-user" /></div>
          <div className="stat-content">
            <div className="stat-value">{studentCount}<small>명</small></div>
            <div className="stat-label">전체 학생</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><i className="bx bx-check-circle" /></div>
          <div className="stat-content">
            <div className="stat-value" id="active-count">{stats ? stats.active : <LoadingStat />}</div>
            <div className="stat-label">활동</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><i className="bx bx-error-circle" /></div>
          <div className="stat-content">
            <div className="stat-value" id="attention-count">{stats ? stats.attention : <LoadingStat />}</div>
            <div className="stat-label">주의 <small>(최근 1주일)</small></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><i className="bx bx-time" /></div>
          <div className="stat-content">
            <div className="stat-value" id="inactive-count">{stats ? stats.inactive : <LoadingStat />}</div>
            <div className="stat-label">미참여</div>
          </div>
        </div>
      </div>

      <div className="student-table-container">
        <table className="student-table">
          <thead>
            <tr>
              <th className="text-center">번호</th>
              <th className="text-center">이름</th>
              <th className="text-center">성별</th>
              <th className="text-center">최근 감정</th>
              <th className="text-center">마지막 활동</th>
              <th className="text-center">감정 기록</th>
              <th className="text-center test-col">SCT</th>
              <th className="text-center test-col">HTP</th>
              <th className="text-center test-col">빗속의<br />사람</th>
              <th className="text-center test-col">가족화</th>
              <th className="text-center test-col">성격검사</th>
              <th className="text-center test-col">교우관계</th>
              <th className="text-center">
                마음 상태
                <button className="status-help-btn" type="button" onClick={onShowStatusHelp} title="상태 기준 보기">
                  <i className="bx bx-help-circle" />
                </button>
              </th>
              <th className="text-center">관리</th>
            </tr>
          </thead>
          <tbody id="student-table-body">
            {students.length > 0 ? students.map((row) => (
              <StudentRow
                key={row.id} row={row}
                onShowTooltip={onShowTooltip} onHideTooltip={onHideTooltip}
                onShowStudentDetail={onShowStudentDetail} onEditStudent={onEditStudent} onDeleteStudent={onDeleteStudent}
              />
            )) : <EmptyStudentsRow />}
          </tbody>
        </table>
      </div>

      <div className="pagination" id="student-pagination" />
      <StatusTooltip tooltip={tooltip} />
      {addModal}
      {editModal}
    </div>
  );
}

// teacherInfo가 있을 때 자동 분기되는 데이터소유 래퍼(Phase 10, 2026-07-05에 CRUD/일괄등록/
// 툴팁까지 전부 흡수 완료). useTeacherStudentsData가 학생목록 조회+배치 감정/검사 조회+검색/
// 정렬+추가/수정/삭제/일괄등록/툴팁 상태를 전부 소유. 학생 상세보기만 아직 미이전인
// teacher/t-students-detail.js(Stage 3 대상)로 계속 위임한다.
export function TeacherStudentsViewManaged({ teacherInfo, isAdminMode }) {
  const hookData = useTeacherStudentsData(teacherInfo, isAdminMode);

  if (hookData.loading) {
    return (
      <div className="students-management" style={{ minHeight: 'calc(100vh - 250px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: '#666' }}>
          <div className="loading-spinner" />
          <p style={{ marginTop: 12 }}>학생 목록을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (hookData.error) {
    return (
      <div className="students-management" style={{ minHeight: 'calc(100vh - 250px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: '#d32f2f' }}>
          <p>학생 목록을 불러오는 중 오류가 발생했습니다.</p>
          <button className="btn btn-primary" type="button" onClick={hookData.refetch}>다시 시도</button>
        </div>
      </div>
    );
  }

  function onShowStudentDetail(studentId) {
    const target = hookData.students.find((s) => s.id === studentId) || { id: studentId };
    if (typeof window.showStudentDetailFull === 'function') {
      window.showStudentDetailFull(target);
    } else if (typeof window.showStudentDetail === 'function') {
      window.showStudentDetail(target);
    } else {
      alert(`학생의 상세 정보를 준비 중입니다. 잠시 후 다시 시도해주세요.`);
    }
  }

  return (
    <TeacherStudentsView
      studentCount={hookData.studentCount}
      students={hookData.rows}
      stats={hookData.stats}
      sortOrder={hookData.sortOrder}
      onShowBulkUpload={hookData.openAddModal}
      onStudentSearch={hookData.onSearch}
      onSortChange={hookData.onSortChange}
      onToggleSortOrder={hookData.onToggleSortOrder}
      onShowStatusHelp={hookData.showStatusHelp}
      onShowTooltip={hookData.showTooltip}
      onHideTooltip={hookData.hideTooltip}
      tooltip={hookData.tooltip}
      onShowStudentDetail={onShowStudentDetail}
      onEditStudent={hookData.openEditModal}
      onDeleteStudent={hookData.deleteStudent}
      addModal={(
        <AddStudentModal
          open={hookData.addModalOpen}
          activeTab={hookData.addModalTab}
          onSwitchTab={hookData.setAddModalTab}
          onClose={hookData.closeAddModal}
          onSubmitIndividual={hookData.submitIndividualStudent}
          onSubmitBulkFile={hookData.submitBulkFile}
          bulkProgress={hookData.bulkProgress}
          onDownloadTemplate={hookData.downloadTemplate}
        />
      )}
      editModal={(
        <EditStudentModal
          student={hookData.editingStudent}
          isAdminMode={isAdminMode}
          onClose={hookData.closeEditModal}
          onSave={hookData.saveEdit}
        />
      )}
    />
  );
}
