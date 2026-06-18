import React from 'react';

function Header({ currentQuarter = 1 }) {
  return (
    <div className="analysis-header teacher-header-unified app-shell__teacher-header">
      <div className="header-content">
        <div className="title-section">
          <h2 className="page-title">
            <i className="bx bx-clipboard" /> AI 검사 분석 시스템
          </h2>
          <p className="page-subtitle">학생들의 심리검사 결과를 종합적으로 분석하고 관리합니다</p>
        </div>
      </div>
      <div className="quarter-selector" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <label htmlFor="quarter-select" style={{ margin: 0, whiteSpace: 'nowrap' }}>조회기간 선택 :</label>
        <select id="quarter-select" defaultValue={String(currentQuarter)} onChange={(event) => window.changeQuarter?.(event.target.value)}>
          <option value="all">전체 보기</option>
          <option value="1">1분기 (3-5월)</option>
          <option value="2">2분기 (6-8월)</option>
          <option value="3">3분기 (9-11월)</option>
          <option value="4">4분기 (12-2월)</option>
        </select>
      </div>
    </div>
  );
}

function SummaryCard({ type, icon, title, value, subtext }) {
  return (
    <div className={`summary-card ${type}`}>
      <div className="card-icon">
        <i className={`bx ${icon}`} />
      </div>
      <div className="card-content">
        <h3>{title}</h3>
        <div className="card-value">{value}</div>
        <div className="card-subtext">{subtext}</div>
      </div>
    </div>
  );
}

function FilterRequired() {
  return (
    <div className="tests-overview-container" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <div className="analysis-header">
        <div className="header-content">
          <div className="title-section">
            <h2 className="page-title">
              <i className="bx bx-clipboard-check" /> 검사 결과
            </h2>
            <p className="page-subtitle">우리 반 학생들의 검사 결과를 확인해보세요</p>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
        <div style={{ textAlign: 'center', background: '#f8f9fa', padding: '40px 60px', borderRadius: 12, border: '2px solid #e9ecef' }}>
          <div style={{ color: '#495057', fontSize: '1.4rem', fontWeight: 600, marginBottom: 8 }}>
            학교, 학년, 반을 선택해주세요
          </div>
          <div style={{ color: '#6c757d', fontSize: '1rem' }}>
            상단 필터에서 조건을 선택하시면 학생 목록이 표시됩니다.
          </div>
        </div>
      </div>
    </div>
  );
}

export function TeacherTestsView({
  needsFilter = false,
  stats = {},
  currentQuarter = 1,
  quarterName = '',
  riskListHtml = '',
  tableRowsHtml = '',
}) {
  if (needsFilter) return <FilterRequired />;

  return (
    <div className="tests-overview" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <Header currentQuarter={currentQuarter} />

      <div className="test-summary-cards">
        <SummaryCard type="total" icon="bx-group" title="전체 학생" value={stats.totalStudents || 0} subtext="명" />
        <SummaryCard type="sct" icon="bx-edit" title="SCT 완료" value={`${stats.sctCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.sctCompletionRate || 0}% 완료`} />
        <SummaryCard type="htp" icon="bx-paint" title="HTP 완료" value={`${stats.htpCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.htpCompletionRate || 0}% 완료`} />
        <SummaryCard type="personality" icon="bx-search" title="성격검사 완료" value={`${stats.personalityCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.personalityCompletionRate || 0}% 완료`} />
        <SummaryCard type="attention" icon="bx-brain" title="AI 위험도 분석" value={stats.highRiskStudents || 0} subtext="명 주의 / 위험" />
      </div>

      <div className="risk-detection-section">
        <h3 className="section-title">
          <i className="bx bx-bell" /> AI 통합 위험 감지 알림
          <span className="risk-count">{stats.priorityStudents?.length || 0}</span>
        </h3>
        <div className="risk-list" dangerouslySetInnerHTML={{ __html: riskListHtml }} />
      </div>

      <div className="test-status-section">
        <h3 className="section-title">
          <i className="bx bx-list-ul" /> 학급 검사 현황 (AI 분석 기반)
          <div className="section-title-buttons">
            <div className="normal-test-actions" id="normal-test-actions">
              <button className="btn btn-success" type="button" onClick={() => window.generateBatchReports?.()} id="batch-report-btn">
                <i className="bx bx-brain" /> 일괄 보고서 생성하기
              </button>
            </div>
            <div className="bulk-actions" id="bulk-test-actions" style={{ display: 'none' }}>
              <span className="selected-count" id="selected-test-count">0명 선택됨</span>
              <button className="btn btn-success" type="button" onClick={() => window.generateBatchReportsForSelectedTests?.()}>
                <i className="bx bx-file-text" /> 선택 학생 보고서 생성
              </button>
              <button className="btn btn-danger" type="button" onClick={() => window.deleteBulkTestsSelected?.()}>
                <i className="bx bx-trash" /> 선택 학생 결과 삭제
              </button>
            </div>
            <button className="btn btn-danger" type="button" onClick={() => window.deleteAllReports?.()} id="delete-all-btn">
              <i className="bx bx-trash" /> {quarterName} 보고서 삭제하기
            </button>
          </div>
        </h3>
        <div className="test-status-table-container">
          <table className="test-status-table">
            <thead>
              <tr>
                <th className="checkbox-column">
                  <label className="checkbox-container">
                    <input type="checkbox" id="select-all-tests" onChange={() => window.toggleSelectAllTests?.()} />
                    <span className="checkmark" />
                  </label>
                </th>
                <th>번호</th>
                <th>이름</th>
                <th>생각탐험수첩<br />(SCT 검사)</th>
                <th>위험도<br />(SCT)</th>
                <th>마음그림여행<br />(HTP 검사)</th>
                <th>위험도<br />(HTP)</th>
                <th>종합분석<br />(SCT, HTP)</th>
                <th>위험도<br />(종합)</th>
                <th className="personality-separator">성격돋보기<br />(성격검사)</th>
                <th>교우관계<br />(교사 보고서)</th>
              </tr>
            </thead>
            <tbody dangerouslySetInnerHTML={{ __html: tableRowsHtml }} />
          </table>
        </div>
      </div>
    </div>
  );
}
