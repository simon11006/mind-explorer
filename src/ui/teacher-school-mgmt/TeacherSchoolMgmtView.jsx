import React from 'react';

export function TeacherSchoolMgmtView({
  accessDenied = false,
  onOpenTeacherTransfer = () => window.openTeacherTransferModal?.(),
  onOpenStudentTransfer = () => window.openStudentTransferModal?.(),
  onOpenSchoolRename = () => window.openSchoolRenameModal?.(),
}) {
  if (accessDenied) {
    return (
      <div className="access-denied" style={{ minHeight: 'calc(100vh - 250px)' }}>
        <i className="bx bx-lock" />
        <h3>접근 권한이 없습니다</h3>
        <p>학교/학급 관리 기능은 관리자만 사용할 수 있습니다.</p>
      </div>
    );
  }

  return (
    <div className="school-management-container" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <div className="analysis-header teacher-header-unified app-shell__teacher-header">
        <div className="header-content">
          <div className="title-section">
            <h2 className="page-title">
              <i className="bx bx-building" /> 학교/학급 관리
            </h2>
            <p className="page-subtitle">교사와 학생의 소속 정보를 일괄 관리하고 학교별 현황을 확인해보세요</p>
          </div>
          <div className="header-actions" />
        </div>
      </div>

      <div className="tab-main-content">
        <div className="school-overview-section">
          <div className="section-header">
            <h3>📊 학교별 현황</h3>
            <span className="section-description">각 학교의 교사, 학생, 학급 현황을 한눈에 확인하세요</span>
          </div>
          <div className="schools-grid" id="schools-grid" />
        </div>

        <div className="individual-management-section">
          <div className="section-header">
            <h3>⚙️ 개별 관리 도구</h3>
          </div>
          <div className="management-tools-grid">
            <div className="tool-card">
              <div className="tool-icon">👨‍🏫</div>
              <h4>교사 소속 변경</h4>
              <p>개별 교사의 소속 학교/학년/반을 변경합니다</p>
              <button className="btn btn-secondary" type="button" onClick={onOpenTeacherTransfer}>교사 이전</button>
            </div>
            <div className="tool-card">
              <div className="tool-icon">👥</div>
              <h4>학생 소속 변경</h4>
              <p>개별 학생의 소속 학교/학년/반을 변경합니다</p>
              <button className="btn btn-secondary" type="button" onClick={onOpenStudentTransfer}>학생 이전</button>
            </div>
            <div className="tool-card">
              <div className="tool-icon">🏫</div>
              <h4>학교명 변경</h4>
              <p>학교명을 변경하고 관련 데이터를 일괄 업데이트합니다</p>
              <button className="btn btn-secondary" type="button" onClick={onOpenSchoolRename}>학교명 변경</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
