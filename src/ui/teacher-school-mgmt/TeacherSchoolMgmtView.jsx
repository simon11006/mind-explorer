import React from 'react';
import './teacher-school-mgmt.css';

function SchoolCard({ school, teachers, students, grades, classes, onDelete }) {
  return (
    <div className="school-card">
      <div className="school-card-header">
        <h4>{school}</h4>
        <div className="school-actions">
          <span className="status-badge active">운영중</span>
          <button
            className="btn btn-danger btn-sm"
            type="button"
            onClick={() => onDelete(school)}
            title="학교 전체 삭제"
          >
            <i className="bx bx-trash" />
          </button>
        </div>
      </div>

      <div className="school-stats">
        <div className="stat-item">
          <div className="stat-icon">👨‍🏫</div>
          <div className="stat-content">
            <span className="stat-value">{teachers}</span>
            <span className="stat-label">교사</span>
          </div>
        </div>
        <div className="stat-item">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <span className="stat-value">{students}</span>
            <span className="stat-label">학생</span>
          </div>
        </div>
        <div className="stat-item">
          <div className="stat-icon">📚</div>
          <div className="stat-content">
            <span className="stat-value">{classes}</span>
            <span className="stat-label">학급</span>
          </div>
        </div>
      </div>

      <div className="school-grades">
        <span className="grades-label">학년:</span>
        <div className="grades-list">
          {grades.length > 0
            ? grades.map(g => <span key={g} className="grade-badge">{g}학년</span>)
            : <span className="no-data">등록된 학년 없음</span>
          }
        </div>
      </div>

      <div className="school-summary">
        <p className="summary-text">
          <i className="bx bx-info-circle" />
          총 {students}명의 학생이 {classes}개 학급에서 학습 중
        </p>
      </div>
    </div>
  );
}

export function TeacherSchoolMgmtView({
  accessDenied = false,
  schoolCards = [],
  onOpenTeacherTransfer = () => window.openTeacherTransferModal?.(),
  onOpenStudentTransfer = () => window.openStudentTransferModal?.(),
  onOpenSchoolRename = () => window.openSchoolRenameModal?.(),
  onDeleteSchool = (school) => window.deleteSchoolData?.(school),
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
          <div className="schools-grid" id="schools-grid">
            {schoolCards.length > 0
              ? schoolCards.map(card => (
                  <SchoolCard
                    key={card.school}
                    school={card.school}
                    teachers={card.teachers}
                    students={card.students}
                    grades={card.grades}
                    classes={card.classes}
                    onDelete={onDeleteSchool}
                  />
                ))
              : (
                <div className="loading-container">
                  <div className="loading-spinner" />
                  <p>학교 정보를 불러오는 중...</p>
                </div>
              )
            }
          </div>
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
