import React, { useEffect, useState } from 'react';

/*
 * teacher/t-sct.js의 showSCTDetail()이 #tab-content에 직접 innerHTML로 그리던
 * "SCT 교사용 보고서" 화면(로딩 애니메이션 + 결과 리포트)을 React로 옮긴 컴포넌트.
 * 점수 계산/AI 분석/Firestore 저장은 전부 classic JS(window.SCTModule.*)가 그대로
 * 수행하고, 이미 계산된 값만 props로 받아 렌더만 한다.
 *
 * 인쇄 계약 보존: 루트 div의 class="sct-result-report"는 window.printSCTTeacherReport()가
 * `.sct-result-report` 셀렉터로 찾는 대상이라 그대로 유지해야 한다.
 */

const LOADING_STEPS = [
  '✓ SCT 응답 데이터 수집',
  '⏳ AI 심리 분석 진행',
  '⏳ 영역별 위험도 평가',
  '⏳ 지도방안 생성',
  '⏳ 분석 결과 저장',
];

function SctLoadingScreen({ studentName }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const interval = setInterval(() => {
      setProgress((p) => Math.min(85, p + Math.random() * 4));
    }, 600);
    const cleanupTimer = setTimeout(() => clearInterval(interval), 120000);
    return () => {
      clearInterval(interval);
      clearTimeout(cleanupTimer);
      document.body.style.overflow = 'auto';
    };
  }, []);

  const activeIndex = progress > 70 ? 4 : progress > 45 ? 3 : progress > 20 ? 2 : 1;

  return (
    <div
      className="test-analysis-loading sct-loading"
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        width: '100%', height: '100%', zIndex: 999999,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        margin: 0, padding: 0, transform: 'none', inset: 0,
      }}
    >
      <div className="loading-container" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', margin: 0, width: '90%', maxWidth: 600 }}>
        <div className="loading-animation">
          <div className="test-icon rotating">📋</div>
          <h3>AI SCT 검사 분석 중...</h3>
          <p>{studentName} 학생의 문장완성검사 결과를<br />전문적으로 분석하고 있습니다.</p>
          <div className="loading-progress">
            <div className="progress-bar">
              <div className="progress-fill animated" style={{ width: `${progress}%` }} />
            </div>
            <div className="progress-percentage">{Math.round(progress)}%</div>
          </div>
          <div className="loading-steps">
            {LOADING_STEPS.map((label, index) => {
              const stepNum = index + 1;
              const cls =
                stepNum < activeIndex ? 'step completed fade-in-step'
                  : stepNum === activeIndex ? 'step active pulse-step'
                  : 'step pending';
              return <div className={cls} key={label}>{label}</div>;
            })}
          </div>
          <div className="loading-info pulse-info">
            <p><i className="bx bx-info-circle spinning" /> 더 정확한 분석을 위해 약 30-60초가 소요됩니다.</p>
          </div>
          <div className="loading-dots">
            <span className="dot" /><span className="dot" /><span className="dot" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SctTeacherReportView({
  loading = false,
  studentName = '',
  testId = '',
  student = {},
  testDateText = '',
  analysisDateText = '',
  totalScore = 0,
  riskText = '',
  riskColor = '#FFC107',
  riskDescription = '',
  overallAssessmentText = '',
  overallAssessmentPending = false,
  domains = [],
  notableResponses = [],
  homeSupportHtml = '',
  onBack = () => window.SCTModule?.ui?.goBackToOverview?.(),
  onPrint = () => window.printSCTTeacherReport?.(),
  onDownload = () => window.SCTModule?.ui?.downloadSCTResponses?.(testId),
  onRegenerate = () => window.SCTModule?.ui?.regenerateSCTAnalysis?.(testId),
}) {
  useEffect(() => {
    if (loading) return undefined;
    document.body.style.overflow = 'auto';
    window.scrollTo({ top: 0, behavior: 'auto' });
    return undefined;
  }, [loading]);

  if (loading) {
    return <SctLoadingScreen studentName={studentName} />;
  }

  return (
    <div className="sct-result-report enhanced-ui" id="sct-printable-area">
      <div
        className="compact-report-header screen-only"
        style={{ background: 'linear-gradient(135deg, #5E35B1 0%, #7986CB 100%)', padding: '6px 30px', minHeight: 'auto', height: 'auto', borderRadius: '12px 12px 0 0' }}
      >
        <div className="compact-header-content" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, minHeight: 'auto' }}>
          <div className="header-left">
            <button type="button" className="btn btn-back" onClick={onBack} style={{ padding: '6px 12px', fontSize: '0.85rem', height: 'auto', minHeight: 'auto' }}>
              <i className="bx bx-arrow-back" /> 목록으로
            </button>
          </div>
          <div className="compact-header-center" style={{ textAlign: 'center', flex: 1 }}>
            <h1 className="compact-report-title" style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: 'white', lineHeight: 1.3, whiteSpace: 'nowrap' }}>
              📋 SCT 생각탐험수첩 결과 보고서 (교사용)
            </h1>
            <div className="compact-student-info" style={{ margin: '10px 0 0 0', fontSize: '1.1rem', fontWeight: 600 }}>
              <span className="student-name" style={{ color: '#FFFFFF', fontSize: '1.1rem', fontWeight: 600, textShadow: '0 1px 3px rgba(0,0,0,0.3)' }}>
                {student.grade}학년 {student.class}반 {student.number}번 {student.name}
              </span>
            </div>
            <div className="compact-test-dates" style={{ margin: '10px 0 0 0', fontSize: '0.9rem', color: '#FFFFFF', display: 'flex', justifyContent: 'center', gap: 15 }}>
              <span style={{ color: '#FFFFFF' }}>검사일: {testDateText}</span>
              <span style={{ color: '#FFFFFF' }}>분석일: {analysisDateText}</span>
            </div>
          </div>
          <div className="header-right">
            <button type="button" className="btn btn-secondary" onClick={onPrint} style={{ padding: '6px 12px', fontSize: '0.85rem', height: 'auto', minHeight: 'auto' }}>
              <i className="bx bx-printer" /> 인쇄
            </button>
            <button type="button" className="btn btn-success" onClick={onDownload} style={{ padding: '6px 12px', fontSize: '0.85rem', height: 'auto', minHeight: 'auto' }}>
              <i className="bx bx-download" /> 응답 다운로드
            </button>
            <button type="button" className="btn btn-info" onClick={onRegenerate} style={{ background: '#E1BEE7', color: '#4A148C', border: 'none', padding: '6px 12px', fontSize: '0.85rem', height: 'auto', minHeight: 'auto' }}>
              <i className="bx bx-refresh" /> 재분석
            </button>
          </div>
        </div>
      </div>

      <div className="print-only-header" style={{ display: 'none' }}>
        <div style={{ textAlign: 'center', marginBottom: 30, padding: 20, borderBottom: '2px solid #333' }}>
          <h1 style={{ margin: '0 0 10px 0', fontSize: 24, color: '#333' }}>📋 SCT 생각탐험수첩 결과 보고서 (교사용)</h1>
          <div style={{ fontSize: 18, fontWeight: 600, color: '#666', marginBottom: 10 }}>
            {student.school || ''} {student.grade}학년 {student.class}반 {student.number}번
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#333', marginBottom: 15 }}>{student.name}</div>
          <div style={{ fontSize: 14, color: '#888' }}>
            <span style={{ marginRight: 20 }}>검사일: {testDateText}</span>
            <span>분석일: {analysisDateText}</span>
          </div>
        </div>
      </div>

      <div className="risk-assessment-section">
        <div className="section-header">
          <h2>
            💖 마음 건강 평가{' '}
            <span className="score-tooltip" data-tooltip={'📊 SCT 종합점수 계산방식\n\n각 영역별 25% + AI 조정'}>
              <i className="bx bx-help-circle" style={{ color: '#666', fontSize: '0.8em', cursor: 'help' }} />
            </span>
          </h2>
        </div>
        <div className="risk-content">
          <div className="risk-score-display">
            <div className="score-circle" style={{ borderColor: riskColor }}>
              <span className="score-number-large" style={{ color: riskColor }}>{totalScore}</span>
              <span className="score-denominator">/10점</span>
            </div>
            <div className="risk-info">
              <div className="risk-level-badge" style={{ backgroundColor: riskColor }}>{riskText}</div>
              <p className="risk-description">{riskDescription}</p>
            </div>
          </div>
          <div className="risk-scale">
            <div className="scale-items">
              <div className="scale-item excellent"><span className="scale-color" style={{ background: '#8BC34A' }} /><span>매우 건강함 (9-10점): 모든 영역에서 건강한 적응</span></div>
              <div className="scale-item good"><span className="scale-color" style={{ background: '#AED581' }} /><span>건강함 (7-8점): 대부분 영역에서 적절한 적응</span></div>
              <div className="scale-item normal"><span className="scale-color" style={{ background: '#FFC107' }} /><span>성장중 (5-6점): 자연스러운 발달 과정</span></div>
              <div className="scale-item attention"><span className="scale-color" style={{ background: '#FF9800' }} /><span>관심 필요 (3-4점): 세심한 관심과 지원이 필요</span></div>
              <div className="scale-item risk"><span className="scale-color" style={{ background: '#F44336' }} /><span>집중 지원 (1-2점): 전문적인 집중 지원 필요</span></div>
            </div>
          </div>
        </div>
      </div>

      <div className="comprehensive-analysis-section">
        <div className="section-header"><h2>🔍 AI 종합 분석</h2></div>
        <div className="analysis-content">
          <div className="overall-assessment">
            {overallAssessmentPending ? (
              <div style={{ textAlign: 'center', padding: 20, background: '#f8f9ff', borderRadius: 8, border: '2px dashed #667eea' }}>
                <i className="bx bx-brain" style={{ fontSize: '2rem', color: '#667eea', marginBottom: 10 }} />
                <p style={{ margin: 0, color: '#667eea', fontWeight: 600 }}>{overallAssessmentText}</p>
              </div>
            ) : (
              <p>
                {overallAssessmentText.split('\n').map((line, i, arr) => (
                  <React.Fragment key={i}>
                    {line}
                    {i < arr.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="domain-analysis-section">
        <div className="section-header"><h3>📊 영역별 상세 분석</h3></div>
        <div className="domain-grid">
          {domains.map((domain) => (
            <div className={`domain-card ${domain.key}-domain`} key={domain.key}>
              <div className="domain-header">
                <h4>{domain.icon} {domain.title}</h4>
                <span className="domain-score" style={{ background: domain.levelColor }}>{domain.score}/10</span>
              </div>
              <div className="domain-content">
                <p className="domain-analysis">{domain.analysis}</p>
                <div className="domain-recommendations">
                  <strong>💡 지도 방안:</strong>
                  <p>{domain.recommendations}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="notable-responses-section">
        <div className="section-header"><h3>📝 주목할 반응들</h3></div>
        <div className="comprehensive-content">
          <div className="response-highlights">
            {notableResponses.map((r, i) => (
              <div className={`response-highlight ${r.priorityClass}`} key={i}>
                <div className="response-question">{r.question}</div>
                <div className="response-answer">&quot;{r.answer}&quot;</div>
                <div className="response-reason"><strong>{r.reason}</strong></div>
                <div className={`sentiment-indicator ${r.priorityClass}`}>{r.priorityIcon}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="home-support-section">
        <div className="section-header">
          <h3>🏡 가정에서의 지원방안</h3>
          <span className="section-badge">학부모 상담용</span>
        </div>
        <div className="home-support-content">
          <div className="support-intro"><p>👨‍👩‍👧‍👦 학부모님께서 가정에서 실천하실 수 있는 구체적인 지원 방법들입니다.</p></div>
          {/* eslint-disable-next-line react/no-danger -- classic SCTModule.utils.formatHomeSupportSuggestions() 출력(신뢰된 자체 포맷터)을 그대로 사용 */}
          <div className="support-suggestions" dangerouslySetInnerHTML={{ __html: homeSupportHtml }} />
        </div>
      </div>

      <div className="teacher-disclaimer">
        <div className="disclaimer-header"><span>⚠️ 검사 결과 활용 시 주의사항</span></div>
        <div className="disclaimer-content">
          <ul>
            <li>본 AI 분석 결과는 학생 이해를 위한 보조자료로만 활용해주시기 바랍니다</li>
            <li>정확한 심리진단은 자격을 갖춘 전문상담사의 직접 검사가 필요합니다</li>
            <li>학생에게 우려사항이 발견될 경우 학교 전문상담교사나 외부 전문기관 연계를 권장합니다</li>
            <li>검사 결과는 학급 지도 참고용으로만 사용하시고, 학생 낙인효과 방지에 주의해주세요</li>
          </ul>
        </div>
      </div>

      <div style={{ textAlign: 'center', margin: '30px 0', padding: 20 }}>
        <button type="button" className="btn btn-primary" onClick={onBack} style={{ padding: '12px 30px', fontSize: '1.1rem' }}>
          <i className="bx bx-arrow-back" /> 목록으로 돌아가기
        </button>
      </div>
    </div>
  );
}
