import React from 'react';
import './teacher-tests.css';
import { useKfdStatuses } from './useKfdStatuses.js';
import { useRelationshipStatuses } from './useRelationshipStatuses.js';
import { computeCombinedRiskAlerts } from './riskAlerts.js';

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

// 위험도 색이 곧 배경색인 클릭 가능한 칩. 클릭하면 해당 검사의 결과보고서가 열린다.
export function RiskChipButton({ level, onClick, title }) {
  const text = RISK_LEVEL_TEXT[level] || level || '-';
  const color = RISK_LEVEL_COLOR[level] || '#FFC107';
  return (
    <button
      type="button"
      className="risk-chip"
      style={{ backgroundColor: color }}
      onClick={onClick}
      title={title || `결과보고서 보기 · 위험도: ${text}`}
    >
      {text}
    </button>
  );
}

// 검사 1종 = 셀 1개. 상태: 미완료 → 텍스트 / 완료·보고서 없음 → 생성 칩 / 보고서 있음 → 위험도 칩.
function TestStatusCell({ completed, reportGenerated, riskLevel, onView, onGenerate, generateTitle }) {
  if (!completed) return <td><span className="incomplete-status">미완료</span></td>;
  if (!reportGenerated) {
    return (
      <td>
        <button className="generate-chip" type="button" onClick={onGenerate} title={generateTitle}>생성</button>
      </td>
    );
  }
  return <td><RiskChipButton level={riskLevel} onClick={onView} /></td>;
}

function RiskLegend() {
  return (
    <div className="risk-legend">
      <span className="risk-legend-label">위험도 색상:</span>
      {Object.keys(RISK_LEVEL_TEXT).map((level) => (
        <span key={level} className="risk-legend-item">
          <span className="risk-legend-dot" style={{ backgroundColor: RISK_LEVEL_COLOR[level] }} />
          {RISK_LEVEL_TEXT[level]}
        </span>
      ))}
    </div>
  );
}

// KFD 상태는 studentTestStatus(classic 소유)와 분리된 useKfdStatuses 훅에서 온다.
// 그래서 legacy status가 아직 로딩 중이어도(kfdStatus는) 독립적으로 렌더할 수 있다.
function KfdCell({ kfdStatus, kfdLoading, onOpenKfdReport }) {
  if (!kfdStatus) {
    return <td><span className="incomplete-status">{kfdLoading ? '상태 확인 중' : '미완료'}</span></td>;
  }
  const { kfdReportGenerated, kfdRiskLevel, kfdTest } = kfdStatus;
  if (!kfdReportGenerated) {
    return (
      <td>
        <button className="generate-chip" type="button" onClick={() => onOpenKfdReport?.(kfdTest?.id)} title="KFD 분석 생성">생성</button>
      </td>
    );
  }
  return <td><RiskChipButton level={kfdRiskLevel || 'excellent'} onClick={() => onOpenKfdReport?.(kfdTest?.id)} /></td>;
}

// 교우관계는 위험도 개념이 없어 RiskChipButton 대신 항상 같은 view-chip을 쓰지만, KfdCell과
// 동일하게 studentTestStatus(classic)와 무관한 useRelationshipStatuses 훅에서 완료·생성 여부를
// 받아 미완료/생성/보기 3단계를 구분한다(이전에는 상태와 무관하게 항상 "보기"만 떴던 버그).
function RelationshipCell({ relationshipStatus, relationshipLoading, onOpenRelationshipReport, studentNumber }) {
  if (!relationshipStatus) {
    return <td><span className="incomplete-status">{relationshipLoading ? '상태 확인 중' : '미완료'}</span></td>;
  }
  if (!relationshipStatus.relationshipReportGenerated) {
    return (
      <td>
        <button className="generate-chip" type="button" onClick={() => onOpenRelationshipReport?.(studentNumber)} title="교우관계 교사용 보고서 생성(클릭 시 안내)">생성</button>
      </td>
    );
  }
  return (
    <td>
      <button className="view-chip" type="button" onClick={() => onOpenRelationshipReport?.(studentNumber)} title="교우관계 교사용 보고서 보기(없으면 생성 안내)">보기</button>
    </td>
  );
}

function StudentStatusRow({ student, status, kfdStatus, kfdLoading, relationshipStatus, relationshipLoading, onCheckboxChange, onShowSCTDetail, onGenerateReport, onShowHTPDetail, onShowProfessionalReport, onViewPersonalityReport, onGeneratePersonalityReport, onOpenRelationshipReport, onOpenPitrReport, onOpenKfdReport }) {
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
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <KfdCell kfdStatus={kfdStatus} kfdLoading={kfdLoading} onOpenKfdReport={onOpenKfdReport} />
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <RelationshipCell relationshipStatus={relationshipStatus} relationshipLoading={relationshipLoading} onOpenRelationshipReport={onOpenRelationshipReport} studentNumber={student.number} />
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
      <TestStatusCell
        completed={!!sct}
        reportGenerated={!!sctReportGenerated}
        riskLevel={status.sctRiskLevel || 'excellent'}
        onView={() => onShowSCTDetail?.(status.sctTest?.id)}
        onGenerate={() => onGenerateReport?.(student.number, 'sct')}
        generateTitle="SCT 분석 생성"
      />
      <TestStatusCell
        completed={!!htp}
        reportGenerated={!!htpReportGenerated}
        riskLevel={status.htpRiskLevel || 'excellent'}
        onView={() => onShowHTPDetail?.(status.htpTest?.id)}
        onGenerate={() => onGenerateReport?.(student.number, 'htp')}
        generateTitle="HTP 분석 생성"
      />
      <TestStatusCell
        completed={!!pitr}
        reportGenerated={!!pitrReportGenerated}
        riskLevel={status.pitrRiskLevel || 'normal'}
        onView={() => onOpenPitrReport?.(status.pitrTest?.id)}
        onGenerate={() => onOpenPitrReport?.(status.pitrTest?.id)}
        generateTitle="PITR 교사용 보고서 생성"
      />
      <KfdCell kfdStatus={kfdStatus} kfdLoading={kfdLoading} onOpenKfdReport={onOpenKfdReport} />
      <td>
        {(sct && htp && sctReportGenerated && htpReportGenerated)
          ? (comprehensiveReportGenerated
            ? <RiskChipButton level={status.comprehensiveRiskLevel || 'excellent'} onClick={() => onShowProfessionalReport?.(student.number)} />
            : <button className="generate-chip" type="button" onClick={() => onGenerateReport?.(student.number, 'comprehensive')} title="종합분석 생성">생성</button>)
          : (sct && htp)
            ? <span className="status-pending">개별분석 대기중</span>
            : <span className="not-available">-</span>}
      </td>
      <td>
        {personalityCompleted
          ? (personalityTeacherReportGenerated
            ? <button className="view-chip" type="button" onClick={() => onViewPersonalityReport?.(status.personalityTest?.id)} title="교사용 전문보고서 보기">보기</button>
            : <button className="generate-chip" type="button" onClick={() => onGeneratePersonalityReport?.(status.personalityTest?.id)} title="교사용 전문보고서 생성">생성</button>)
          : <span className="incomplete-status">미완료</span>}
      </td>
      <RelationshipCell relationshipStatus={relationshipStatus} relationshipLoading={relationshipLoading} onOpenRelationshipReport={onOpenRelationshipReport} studentNumber={student.number} />
    </tr>
  );
}

function StudentStatusTable({ sortedStudents, studentTestStatus, pitrStatuses, kfdStatuses, kfdLoading, relationshipStatuses, relationshipLoading, onCheckboxChange, onShowSCTDetail, onGenerateReport, onShowHTPDetail, onShowProfessionalReport, onViewPersonalityReport, onGeneratePersonalityReport, onOpenRelationshipReport, onOpenPitrReport, onOpenKfdReport }) {
  if (!sortedStudents?.length) {
    return <tr><td colSpan={10}>데이터를 불러오는 중...</td></tr>;
  }
  return (
    <>
      {sortedStudents.map((student) => {
        const baseStatus = studentTestStatus?.[student.number] || {};
        const pitrStatus = pitrStatuses?.[String(student.number)] || pitrStatuses?.[student.number] || {};
        return (
          <StudentStatusRow key={student.id || student.number} student={student} status={{ ...baseStatus, ...pitrStatus }} kfdStatus={kfdStatuses?.[student.number] || kfdStatuses?.[String(student.number)]} kfdLoading={kfdLoading} relationshipStatus={relationshipStatuses?.[student.number] || relationshipStatuses?.[String(student.number)]} relationshipLoading={relationshipLoading} onCheckboxChange={onCheckboxChange} onShowSCTDetail={onShowSCTDetail} onGenerateReport={onGenerateReport} onShowHTPDetail={onShowHTPDetail} onShowProfessionalReport={onShowProfessionalReport} onViewPersonalityReport={onViewPersonalityReport} onGeneratePersonalityReport={onGeneratePersonalityReport} onOpenRelationshipReport={onOpenRelationshipReport} onOpenPitrReport={onOpenPitrReport} onOpenKfdReport={onOpenKfdReport} />
        );
      })}
    </>
  );
}

const RISK_SOURCE_LABEL = {
  comprehensive: 'AI 종합 위험도',
  pitr: '빗속의 사람(PITR) 위험도',
  kfd: '가족그림탐험(KFD) 위험도',
};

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
        const worstLevel = student.reasons.some((r) => r.level === 'danger') ? 'danger' : 'attention';
        const icon = worstLevel === 'danger' ? '🚨' : '⚠️';
        return (
          <div key={student.number} className={`risk-item ${worstLevel} ai-enhanced`}>
            <div className="risk-student-info">
              <div className="student-name">{student.number}번 {student.name}</div>
              {student.reasons.map((reason, idx) => (
                <div className="ai-risk-summary" key={`${reason.source}-${idx}`}>
                  <span className="risk-icon">{icon}</span>
                  <span className="risk-text">{RISK_SOURCE_LABEL[reason.source]}: {RISK_LEVEL_TEXT[reason.level] || reason.level}</span>
                  {reason.score != null ? <span className="risk-score">({reason.score}점)</span> : null}
                </div>
              ))}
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

function SummaryCard({ type, title, value, subtext, hasRisk = false }) {
  return (
    <div className={`summary-card ${type}${hasRisk ? ' has-risk' : ''}`}>
      <p className="card-label">{title}</p>
      <p className="card-value">{value}</p>
      {subtext ? <p className="card-subtext">{subtext}</p> : null}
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
  // 교우관계도 KFD와 같은 이유(classic이 채우는 studentTestStatus에 없음)로 별도 훅에서 온다.
  const { statuses: relationshipStatuses, loading: relationshipLoading } = useRelationshipStatuses(sortedStudents);
  // useRelationshipStatuses는 월/분기 필터 없이 "학교/학년/반 일치"만으로 조회하므로(훅 자체 주석
  // 참고), 전학 등으로 현재 명단에는 없는 옛 학생의 기록까지 셀 수 있다(예: 완료 17/전체 16처럼
  // 분모를 넘는 표시). 통계 카드는 현재 명단(sortedStudents) 기준으로만 세어 비율이 100%를
  // 넘지 않게 한다 — 행별 셀은 각 학생 번호로만 조회하므로 이 영향을 받지 않아 그대로 둔다.
  const relationshipCompletedCount = (sortedStudents || []).filter((s) => relationshipStatuses?.[s.number]).length;

  // AI 통합 위험 감지: classic이 계산해 넘겨준 종합(SCT+HTP) 위험 목록(priorityStudents)에
  // PITR/KFD 위험 신호를 React 쪽에서 병합한다(riskAlerts.js 참고 — classic-ratchet 때문에
  // classic 파일은 못 건드림). classic은 항상 배열을 넘기므로(buildTestsOverviewMountOptions
  // 참고), priorityStudents가 배열이면(빈 배열 포함) 병합하고, 진짜 레거시 HTML 문자열
  // 폴백 경로(riskListHtml, priorityStudents === null)일 때만 병합을 건너뛴다.
  // (메모이제이션 없이 직접 계산: 이 컴포넌트는 훅 디스패처 없이 순수 함수로도 호출되므로
  // useMemo 등 훅을 여기서 새로 쓰지 않는다 — tests/ui/teacher-tests-view.test.jsx 참고)
  const combinedRiskAlerts = priorityStudents === null ? null : computeCombinedRiskAlerts({
    classicPriorityStudents: priorityStudents,
    sortedStudents: sortedStudents || [],
    pitrStatuses,
    kfdStatuses,
  });

  if (needsFilter) return <FilterRequired />;

  return (
    <div className="tests-overview mte-teacher-tests" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <Header currentQuarter={currentQuarter} onChangeQuarter={onChangeQuarter} />

      <div className="test-summary-cards">
        <SummaryCard type="total" title="전체 학생" value={stats.totalStudents || 0} subtext="명" />
        <SummaryCard type="sct" title="SCT 완료" value={`${stats.sctCompleted || 0}/${stats.totalStudents || 0}`} subtext="생각탐험수첩" />
        <SummaryCard type="htp" title="HTP 완료" value={`${stats.htpCompleted || 0}/${stats.totalStudents || 0}`} subtext="마음그림여행" />
        <SummaryCard type="pitr" title="PITR 완료" value={`${Object.keys(pitrStatuses || {}).length}/${stats.totalStudents || 0}`} subtext="빗속의 사람" />
        <SummaryCard type="kfd" title="KFD 완료" value={`${Object.keys(kfdStatuses || {}).length}/${stats.totalStudents || 0}`} subtext="가족그림탐험" />
        <SummaryCard type="personality" title="성격검사 완료" value={`${stats.personalityCompleted || 0}/${stats.totalStudents || 0}`} subtext="5요인검사" />
        <SummaryCard type="relationship" title="교우관계 검사 완료" value={`${relationshipCompletedCount}/${stats.totalStudents || 0}`} subtext="교우관계지도" />
      </div>

      <div className="risk-detection-section">
        <h3 className="section-title">
          <i className="bx bx-bell" /> AI 통합 위험 감지 알림
          <span className="risk-count">{combinedRiskAlerts?.length || 0}</span>
        </h3>
        {priorityStudents !== null
          ? <div className="risk-list"><RiskList students={combinedRiskAlerts} /></div>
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
        <RiskLegend />
        <p className="test-status-hint">
          <i className="bx bx-info-circle" aria-hidden="true" />{' '}
          <span className="test-status-hint-chip">건강함</span> 같은 <strong>색깔 결과 버튼</strong>이나 <strong>보기</strong>를 누르면 결과지가 열립니다.
          {' '}<strong>생성</strong>은 아직 보고서가 없는 검사이며, 누르면 AI가 교사용 보고서를 만듭니다.
        </p>
        <div className="test-status-table-container">
          <table className="test-status-table">
            <thead>
              <tr>
                <th className="checkbox-column" rowSpan={2}>
                  <label className="checkbox-container">
                    <input type="checkbox" id="select-all-tests" onChange={onToggleSelectAll} />
                    <span className="checkmark" />
                  </label>
                </th>
                <th rowSpan={2}>번호</th>
                <th rowSpan={2}>이름</th>
                <th colSpan={4} className="test-status-table-group">개별 검사</th>
                <th rowSpan={2}>종합분석</th>
                <th colSpan={2} className="test-status-table-group">추가 검사</th>
              </tr>
              <tr>
                <th>생각탐험수첩<br />(SCT 검사)</th>
                <th>마음그림여행<br />(HTP 검사)</th>
                <th>빗속의 사람<br />(PITR 검사)</th>
                <th>가족그림탐험<br />(KFD 검사)</th>
                <th>성격돋보기<br />(성격검사)</th>
                <th>교우관계<br />(교사 보고서)</th>
              </tr>
            </thead>
            {sortedStudents !== null
              ? <tbody><StudentStatusTable sortedStudents={sortedStudents} studentTestStatus={stats.studentTestStatus} pitrStatuses={pitrStatuses} kfdStatuses={kfdStatuses} kfdLoading={kfdLoading} relationshipStatuses={relationshipStatuses} relationshipLoading={relationshipLoading} onCheckboxChange={onCheckboxChange} onShowSCTDetail={onShowSCTDetail} onGenerateReport={onGenerateReport} onShowHTPDetail={onShowHTPDetail} onShowProfessionalReport={onShowProfessionalReport} onViewPersonalityReport={onViewPersonalityReport} onGeneratePersonalityReport={onGeneratePersonalityReport} onOpenRelationshipReport={onOpenRelationshipReport} onOpenPitrReport={onOpenPitrReport} onOpenKfdReport={onOpenKfdReport} /></tbody>
              : <tbody dangerouslySetInnerHTML={{ __html: tableRowsHtml }} />}
          </table>
        </div>
      </div>
    </div>
  );
}
