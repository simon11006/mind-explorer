import React from 'react';
import './teacher-tests.css';
import { useKfdStatuses } from './useKfdStatuses.js';

// RISK_LEVEL_TEXT/COLOR/RiskBadge는 KFD 교사 리포트(src/ui/teacher-kfd/KfdDetailReport.jsx)에서도
// 재사용한다 — riskLevel 표기를 이 파일과 KFD 리포트가 서로 다르게 표시하지 않도록 단일 소스로 유지.
export const RISK_LEVEL_TEXT = {
  excellent: '매우 건강함',
  good: '건강함',
  normal: '성장중',
  attention: '관심 필요',
  danger: '집중 지원',
};

export const RISK_LEVEL_COLOR = {
  excellent: '#00BCD4',
  good: '#8BC34A',
  normal: '#F9A825',
  attention: '#F57C00',
  danger: '#F44336',
};

export function RiskBadge({ level }) {
  const text = RISK_LEVEL_TEXT[level] || level || '-';
  const color = RISK_LEVEL_COLOR[level] || '#FFC107';
  return (
    <span className={`urgency-badge ${level}`} style={{ backgroundColor: color, color: 'white' }}>
      {text}
    </span>
  );
}

// KFD 상태는 studentTestStatus(classic 소유)와 분리된 useKfdStatuses 훅에서 온다.
// 그래서 legacy status가 아직 로딩 중이어도(kfdStatus는) 독립적으로 렌더할 수 있다.
function KfdCells({ kfdStatus, kfdLoading, onOpenKfdReport }) {
  if (!kfdStatus) {
    return (
      <>
        <td><span className="incomplete-status">{kfdLoading ? '상태 확인 중' : '미완료'}</span></td>
        <td><span className="not-available">-</span></td>
      </>
    );
  }
  const { kfdReportGenerated, kfdRiskLevel, kfdTest } = kfdStatus;
  return (
    <>
      <td>
        {kfdReportGenerated
          ? <button className="btn btn-xs btn-secondary" type="button" onClick={() => onOpenKfdReport?.(kfdTest?.id)}>결과보기</button>
          : <button className="btn btn-xs btn-warning" type="button" onClick={() => onOpenKfdReport?.(kfdTest?.id)} title="KFD 분석 생성"><i className="bx bx-brain" /> 생성</button>}
      </td>
      <td>
        {kfdReportGenerated ? <RiskBadge level={kfdRiskLevel || 'excellent'} /> : <span className="not-available">-</span>}
      </td>
    </>
  );
}

function StudentStatusRow({ student, status, kfdStatus, kfdLoading, onCheckboxChange, onShowSCTDetail, onGenerateReport, onShowHTPDetail, onShowProfessionalReport, onViewPersonalityReport, onGeneratePersonalityReport, onOpenRelationshipReport, onOpenPitrReport, onOpenKfdReport }) {
  if (!status) {
    return (
      <tr data-student-id={student.id} data-student-number={student.number}>
        <td className="checkbox-column">
          <label className="checkbox-container">
            <input type="checkbox" className="test-checkbox" value={student.id} onChange={onCheckboxChange} />
            <span className="checkmark" />
          </label>
        </td>
        <td>{student.number}</td>
        <td>{student.name}</td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="not-available">-</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="not-available">-</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="not-available">-</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="not-available">-</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <KfdCells kfdStatus={kfdStatus} kfdLoading={kfdLoading} onOpenKfdReport={onOpenKfdReport} />
      </tr>
    );
  }

  const { sct, htp, pitr, sctReportGenerated, htpReportGenerated, pitrReportGenerated, comprehensiveReportGenerated, personalityCompleted, personalityTeacherReportGenerated } = status;

  return (
    <tr data-student-id={student.id} data-student-number={student.number}>
      <td className="checkbox-column">
        <label className="checkbox-container">
          <input type="checkbox" className="test-checkbox" value={student.id} onChange={onCheckboxChange} />
          <span className="checkmark" />
        </label>
      </td>
      <td>{student.number}</td>
      <td>{student.name}</td>
      <td>
        {sct ? (sctReportGenerated
          ? <button className="btn btn-xs btn-primary" type="button" onClick={() => onShowSCTDetail?.(status.sctTest?.id)}>결과보기</button>
          : <button className="btn btn-xs btn-info" type="button" onClick={() => onGenerateReport?.(student.number, 'sct')} title="SCT 분석 생성"><i className="bx bx-brain" /> 생성</button>)
          : <span className="incomplete-status">미완료</span>}
      </td>
      <td>
        {sct && sctReportGenerated ? <RiskBadge level={status.sctRiskLevel || 'excellent'} /> : <span className="not-available">-</span>}
      </td>
      <td>
        {htp ? (htpReportGenerated
          ? <button className="btn btn-xs btn-secondary" type="button" onClick={() => onShowHTPDetail?.(status.htpTest?.id)}>결과보기</button>
          : <button className="btn btn-xs btn-warning" type="button" onClick={() => onGenerateReport?.(student.number, 'htp')} title="HTP 분석 생성"><i className="bx bx-brain" /> 생성</button>)
          : <span className="incomplete-status">미완료</span>}
      </td>
      <td>
        {htp && htpReportGenerated ? <RiskBadge level={status.htpRiskLevel || 'excellent'} /> : <span className="not-available">-</span>}
      </td>
      <td>
        {pitr ? (pitrReportGenerated
          ? <button className="btn btn-xs btn-secondary" type="button" onClick={() => onOpenPitrReport?.(status.pitrTest?.id)}>결과보기</button>
          : <button className="btn btn-xs btn-warning" type="button" onClick={() => onOpenPitrReport?.(status.pitrTest?.id)} title="PITR 교사용 보고서 생성"><i className="bx bx-brain" /> 생성</button>)
          : <span className="incomplete-status">미완료</span>}
      </td>
      <td>
        {pitr && pitrReportGenerated ? <RiskBadge level={status.pitrRiskLevel || 'normal'} /> : <span className="not-available">-</span>}
      </td>
      <td>
        {(sct && htp && sctReportGenerated && htpReportGenerated)
          ? (comprehensiveReportGenerated
            ? <button className="btn btn-xs btn-success" type="button" onClick={() => onShowProfessionalReport?.(student.number)}>결과보기</button>
            : <button className="btn btn-xs btn-success" type="button" onClick={() => onGenerateReport?.(student.number, 'comprehensive')} title="종합분석 생성"><i className="bx bx-analyze" /> 생성</button>)
          : (sct && htp)
            ? <span className="status-pending">개별분석 대기중</span>
            : <span className="not-available">-</span>}
      </td>
      <td>
        {(sct && htp && comprehensiveReportGenerated)
          ? <RiskBadge level={status.comprehensiveRiskLevel || 'excellent'} />
          : <span className="not-available">-</span>}
      </td>
      <td className="personality-separator">
        {personalityCompleted
          ? (personalityTeacherReportGenerated
            ? <button className="btn btn-xs btn-info" type="button" onClick={() => onViewPersonalityReport?.(status.personalityTest?.id)} title="교사용 전문보고서 보기">📋 결과보기</button>
            : <button className="btn btn-xs btn-success" type="button" onClick={() => onGeneratePersonalityReport?.(status.personalityTest?.id)} title="교사용 전문보고서 생성">📋 생성</button>)
          : <span className="incomplete-status">미완료</span>}
      </td>
      <td>
        <button className="btn btn-xs btn-success" type="button" onClick={() => onOpenRelationshipReport?.(student.number)} title="교우관계 교사용 보고서 보기(없으면 생성 안내)">🤝 보고서</button>
      </td>
      <KfdCells kfdStatus={kfdStatus} kfdLoading={kfdLoading} onOpenKfdReport={onOpenKfdReport} />
    </tr>
  );
}

function StudentStatusTable({ sortedStudents, studentTestStatus, pitrStatuses, kfdStatuses, kfdLoading, onCheckboxChange, onShowSCTDetail, onGenerateReport, onShowHTPDetail, onShowProfessionalReport, onViewPersonalityReport, onGeneratePersonalityReport, onOpenRelationshipReport, onOpenPitrReport, onOpenKfdReport }) {
  if (!sortedStudents?.length) {
    return <tr><td colSpan={15}>데이터를 불러오는 중...</td></tr>;
  }
  return (
    <>
      {sortedStudents.map((student) => {
        const baseStatus = studentTestStatus?.[student.number] || {};
        const pitrStatus = pitrStatuses?.[String(student.number)] || pitrStatuses?.[student.number] || {};
        return (
          <StudentStatusRow key={student.id || student.number} student={student} status={{ ...baseStatus, ...pitrStatus }} kfdStatus={kfdStatuses?.[student.number] || kfdStatuses?.[String(student.number)]} kfdLoading={kfdLoading} onCheckboxChange={onCheckboxChange} onShowSCTDetail={onShowSCTDetail} onGenerateReport={onGenerateReport} onShowHTPDetail={onShowHTPDetail} onShowProfessionalReport={onShowProfessionalReport} onViewPersonalityReport={onViewPersonalityReport} onGeneratePersonalityReport={onGeneratePersonalityReport} onOpenRelationshipReport={onOpenRelationshipReport} onOpenPitrReport={onOpenPitrReport} onOpenKfdReport={onOpenKfdReport} />
        );
      })}
    </>
  );
}

function RiskList({ students = [] }) {
  if (!students.length) {
    return (
      <div className="no-risk" style={{ textAlign: 'center' }}>
        <i className="bx bx-check-circle" />
        <p style={{ textAlign: 'center', margin: '10px 0' }}>AI 분석 결과 현재 고위험 학생이 없습니다.</p>
        <p className="ai-confidence" style={{ textAlign: 'center', margin: '5px 0' }}>분석 신뢰도: 높음</p>
      </div>
    );
  }
  return (
    <>
      {students.map((student) => {
        const level = student.comprehensiveRisk?.level;
        const score = student.comprehensiveRisk?.score;
        const icon = level === 'danger' ? '🚨' : '⚠️';
        const levelText = RISK_LEVEL_TEXT[level] || level || '';
        return (
          <div key={student.number} className={`risk-item ${level} ai-enhanced`}>
            <div className="risk-student-info">
              <div className="student-name">{student.number}번 {student.name}</div>
              <div className="ai-risk-summary">
                <span className="risk-icon">{icon}</span>
                <span className="risk-text">AI 종합 위험도: {levelText}</span>
                <span className="risk-score">({score}점)</span>
              </div>
              <div className="ai-recommendation-preview">전문적 상담과 지속적 관찰이 필요한 학생입니다</div>
            </div>
          </div>
        );
      })}
    </>
  );
}

function Header({ currentQuarter = 1, onChangeQuarter }) {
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
        <select id="quarter-select" defaultValue={String(currentQuarter)} onChange={(event) => onChangeQuarter?.(event.target.value)}>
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
  priorityStudents = null,
  riskListHtml = '',
  sortedStudents = null,
  pitrStatuses = {},
  tableRowsHtml = '',
  onChangeQuarter = (value) => window.changeQuarter?.(value),
  onGenerateBatchReports = () => window.generateBatchReports?.(),
  onGenerateBatchReportsForSelected = () => window.generateBatchReportsForSelectedTests?.(),
  onDeleteBulkSelected = () => window.deleteBulkTestsSelected?.(),
  onDeleteAllReports = () => window.deleteAllReports?.(),
  onToggleSelectAll = () => window.toggleSelectAllTests?.(),
  onCheckboxChange = () => window.updateSelectAllTestsState?.(),
  onShowSCTDetail = (id) => window.showSCTDetailFromOverview?.(id),
  onGenerateReport = (number, type) => window.generateIndividualReport?.(number, type),
  onShowHTPDetail = (id) => window.showHTPDetailFromOverview?.(id),
  onShowProfessionalReport = (number) => window.showProfessionalReport?.(number),
  onViewPersonalityReport = (id) => window.viewPersonalityTeacherReport?.(id),
  onGeneratePersonalityReport = (id) => window.generatePersonalityTeacherReport?.(id),
  onOpenRelationshipReport = (number) => window.openRelationshipTeacherReport?.(number),
  onOpenPitrReport = (id) => window.openPitrTeacherReport?.(id),
  // onOpenKfdReport: SCT/HTP와 달리 "생성"/"결과보기" 버튼 둘 다 동일한 이 콜백을 testId로 호출하는
  // 단일 통합 진입점이다(별도의 generate/view 콜백이 없음). Task 11이 연결할
  // window.openKfdTeacherReport(testId) 핸들러는 반드시 내부에서 해당 테스트의 교사 분석 리포트가
  // 이미 존재하는지(결과보기) 아닌지(생성)를 판단해 분기해야 하며, 항상 "생성"만 한다고 가정하면 안 된다.
  onOpenKfdReport = (testId) => window.openKfdTeacherReport?.(testId),
}) {
  // KFD 상태는 classic이 채우는 stats.studentTestStatus와 무관하게 이 훅이 직접 kfd_tests를 조회한다.
  // (사유: useKfdStatuses.js 상단 주석 참고 — overview-classic.js는 클래식 파일이라 코드 추가 금지)
  // 참고: SCT/HTP/personality/relationship 컬럼은 classic 코드에서 이미 값이 채워진 채로 내려오지만,
  // KFD 컬럼은 이 훅이 별도로 Firestore를 비동기 조회해 채운다(Task 9의 useKfdHistory와 동일 패턴).
  // 그래서 첫 렌더 시 나머지 컬럼은 채워져 있어도 KFD 컬럼만 잠깐 "상태 확인 중"으로 보일 수 있다 — 의도된 동작.
  const { statuses: kfdStatuses, loading: kfdLoading } = useKfdStatuses(sortedStudents);

  if (needsFilter) return <FilterRequired />;

  return (
    <div className="tests-overview mte-teacher-tests" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <Header currentQuarter={currentQuarter} onChangeQuarter={onChangeQuarter} />

      <div className="test-summary-cards">
        <SummaryCard type="total" icon="bx-group" title="전체 학생" value={stats.totalStudents || 0} subtext="명" />
        <SummaryCard type="sct" icon="bx-edit" title="SCT 완료" value={`${stats.sctCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.sctCompletionRate || 0}% 완료`} />
        <SummaryCard type="htp" icon="bx-paint" title="HTP 완료" value={`${stats.htpCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.htpCompletionRate || 0}% 완료`} />
        <SummaryCard type="pitr" icon="bx-cloud-rain" title="PITR 완료" value={`${Object.keys(pitrStatuses || {}).length}/${stats.totalStudents || 0}`} subtext="빗속의 나" />
        <SummaryCard type="personality" icon="bx-search" title="성격검사 완료" value={`${stats.personalityCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.personalityCompletionRate || 0}% 완료`} />
        <SummaryCard type="attention" icon="bx-brain" title="AI 위험도 분석" value={stats.highRiskStudents || 0} subtext="명 주의 / 위험" />
      </div>

      <div className="risk-detection-section">
        <h3 className="section-title">
          <i className="bx bx-bell" /> AI 통합 위험 감지 알림
          <span className="risk-count">{stats.priorityStudents?.length || 0}</span>
        </h3>
        {priorityStudents !== null
          ? <div className="risk-list"><RiskList students={priorityStudents} /></div>
          : <div className="risk-list" dangerouslySetInnerHTML={{ __html: riskListHtml }} />}
      </div>

      <div className="test-status-section">
        <h3 className="section-title">
          <i className="bx bx-list-ul" /> 학급 검사 현황 (AI 분석 기반)
          <div className="section-title-buttons">
            <div className="normal-test-actions" id="normal-test-actions">
              <button className="btn btn-success" type="button" onClick={onGenerateBatchReports} id="batch-report-btn">
                <i className="bx bx-brain" /> 일괄 보고서 생성하기
              </button>
            </div>
            <div className="bulk-actions" id="bulk-test-actions" style={{ display: 'none' }}>
              <span className="selected-count" id="selected-test-count">0명 선택됨</span>
              <button className="btn btn-success" type="button" onClick={onGenerateBatchReportsForSelected}>
                <i className="bx bx-file-text" /> 선택 학생 보고서 생성
              </button>
              <button className="btn btn-danger" type="button" onClick={onDeleteBulkSelected}>
                <i className="bx bx-trash" /> 선택 학생 결과 삭제
              </button>
            </div>
            <button className="btn btn-danger" type="button" onClick={onDeleteAllReports} id="delete-all-btn">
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
                    <input type="checkbox" id="select-all-tests" onChange={onToggleSelectAll} />
                    <span className="checkmark" />
                  </label>
                </th>
                <th>번호</th>
                <th>이름</th>
                <th>생각탐험수첩<br />(SCT 검사)</th>
                <th>위험도<br />(SCT)</th>
                <th>마음그림여행<br />(HTP 검사)</th>
                <th>위험도<br />(HTP)</th>
                <th>빗속의 나<br />(PITR 검사)</th>
                <th>위험도<br />(PITR)</th>
                <th>종합분석<br />(SCT, HTP)</th>
                <th>위험도<br />(종합)</th>
                <th className="personality-separator">성격돋보기<br />(성격검사)</th>
                <th>교우관계<br />(교사 보고서)</th>
                <th>가족그림탐험<br />(KFD 검사)</th>
                <th>위험도<br />(KFD)</th>
              </tr>
            </thead>
            {sortedStudents !== null
              ? <tbody><StudentStatusTable sortedStudents={sortedStudents} studentTestStatus={stats.studentTestStatus} pitrStatuses={pitrStatuses} kfdStatuses={kfdStatuses} kfdLoading={kfdLoading} onCheckboxChange={onCheckboxChange} onShowSCTDetail={onShowSCTDetail} onGenerateReport={onGenerateReport} onShowHTPDetail={onShowHTPDetail} onShowProfessionalReport={onShowProfessionalReport} onViewPersonalityReport={onViewPersonalityReport} onGeneratePersonalityReport={onGeneratePersonalityReport} onOpenRelationshipReport={onOpenRelationshipReport} onOpenPitrReport={onOpenPitrReport} onOpenKfdReport={onOpenKfdReport} /></tbody>
              : <tbody dangerouslySetInnerHTML={{ __html: tableRowsHtml }} />}
          </table>
        </div>
      </div>
    </div>
  );
}
