import React from 'react';

export function TeacherAnalysisView({
  needsFilter = false,
  onPrevMonth = () => window.changeEmotionMonth?.(-1),
  onNextMonth = () => window.changeEmotionMonth?.(1),
  onShowPatternTab = (tab) => window.showPatternTab?.(tab),
  onShowCriteria = (tab) => window.showCriteria?.(tab),
  onRegenerateAI = () => window.regenerateAIPredictions?.(),
  onDownloadScreenshot = () => window.downloadAnalysisScreenshot?.(),
}) {
  if (needsFilter) {
    return (
      <div className="analysis-container" style={{ minHeight: 'calc(100vh - 250px)' }}>
        <div className="analysis-header">
          <div className="header-content">
            <div className="title-section">
              <h2 className="page-title">
                <i className="bx bx-bar-chart-alt-2" /> 감정 분석
              </h2>
              <p className="page-subtitle">우리 반 학생들의 감정 패턴을 분석해보세요</p>
            </div>
          </div>
        </div>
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

  return (
    <div className="analysis-container" style={{ minHeight: 'calc(100vh - 250px)' }}>
      {/* 헤더 */}
      <div className="analysis-header teacher-header-unified app-shell__teacher-header">
        <div className="header-content">
          <div className="title-section">
            <h2 className="page-title">
              <i className="bx bx-trending-up" /> 감정 분석 - 장기 트렌드
            </h2>
            <p className="page-subtitle">학급의 감정 패턴을 깊이 분석하여 교육적 인사이트를 제공합니다</p>
          </div>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary btn-sm download-btn" type="button" onClick={onDownloadScreenshot} title="결과 다운로드">
            <i className="bx bx-download" /> 결과 다운로드
          </button>
        </div>
      </div>

      {/* 1. 장기 트렌드 대시보드 */}
      <div className="trend-dashboard section-card" style={{ marginBottom: 10 }}>
        <h3 className="section-title">
          <i className="bx bx-line-chart" /> 장기 트렌드 대시보드
        </h3>
        <div className="key-metrics" id="key-metrics" style={{ marginBottom: 10 }}>
          <div className="loading-container">
            <div className="loading-spinner" />
          </div>
        </div>
        <div className="trend-charts" style={{ marginBottom: 10 }}>
          <div className="chart-container">
            <h4 className="chart-title" id="positivity-chart-title">📈 긍정률 변화 추이 (최근 6개월)</h4>
            <div className="chart-canvas-container">
              <canvas id="positivity-trend-chart" />
            </div>
          </div>
          <div className="chart-container">
            <h4 className="chart-title">🚨 위험 신호 발생 빈도 (최근 6개월)</h4>
            <div className="chart-canvas-container">
              <canvas id="risk-trend-chart" />
            </div>
          </div>
          <div className="chart-container">
            <h4 className="chart-title" id="pattern-chart-title">📅 요일별 감정 패턴 (최근 1개월)</h4>
            <div className="chart-canvas-container">
              <canvas id="weekday-pattern-chart" />
            </div>
          </div>
          <div className="chart-container">
            <div className="emotion-chart-header">
              <h4 className="chart-title">🎭 월별 감정분포 현황</h4>
              <div className="month-navigator">
                <button id="prev-emotion-month" className="nav-btn" type="button" onClick={onPrevMonth}>◀</button>
                <span id="current-emotion-month" className="current-month">6월</span>
                <button id="next-emotion-month" className="nav-btn" type="button" onClick={onNextMonth}>▶</button>
              </div>
            </div>
            <div className="chart-canvas-container">
              <canvas id="emotion-distribution-chart" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. 감정 패턴별 학생 분류 */}
      <div className="student-profiles section-card">
        <h3 className="section-title">
          👥 감정 패턴별 학생 분류 <span className="period-indicator">(최근 1개월)</span>
        </h3>
        <div className="profile-tabs">
          {[
            { tab: 'at-risk', label: '🔴 위험형' },
            { tab: 'attention', label: '🟡 관심형' },
            { tab: 'improving', label: '📈 개선형' },
            { tab: 'stable', label: '🟢 안정형' },
            { tab: 'normal', label: '⚪ 일반형' },
          ].map(({ tab, label }, i) => (
            <button
              key={tab}
              className={`profile-tab-btn${i === 0 ? ' active' : ''}`}
              data-tab={tab}
              type="button"
              onClick={() => onShowPatternTab(tab)}
            >
              {label}{' '}
              <span
                className="criteria-btn"
                onClick={e => { e.stopPropagation(); onShowCriteria(tab); }}
                title="분류 기준 보기"
              >❓</span>
            </button>
          ))}
        </div>
        <div className="profile-content" id="profile-content">
          <div className="loading-container">
            <div className="loading-spinner" />
            <p>학생 패턴을 분석 중입니다...</p>
          </div>
        </div>
        <div className="risk-explanation">
          <p>
            <strong>💡 위험신호란?</strong> 학생 카드에 표시되는 빨간색 숫자는 최근 한 달 내 부정 감정(슬퍼, 화가 나, 짜증나, 걱정돼)을 강도 5단계로 기록한 횟수입니다. 이는 해당 학생이 심리적 어려움을 겪고 있을 가능성을 나타내는 지표로 활용됩니다.
          </p>
        </div>
      </div>

      {/* 3. 맞춤형 활동 제안 */}
      <div className="activity-recommendation section-card">
        <div className="activity-header">
          <h3 className="section-title">
            <i className="bx bx-palette" style={{ color: '#4CAF50' }} /> 맞춤형 활동 제안
          </h3>
          <button className="btn btn-refresh" type="button" onClick={onRegenerateAI}>
            <i className="bx bx-refresh" /> 새로고침
          </button>
        </div>
        <div className="activity-intro">
          <p className="activity-description" style={{ marginBottom: 4, fontSize: '1.05em' }}>
            <i className="bx bx-lightbulb" /> 최근 한 달 학급 감정을 분석하여 학생들의 정서적 성장을 돕는 맞춤형 활동을 제안합니다
          </p>
          <p className="activity-tip" style={{ color: '#666', fontSize: '0.85em', marginTop: 0, marginBottom: 0 }}>
            💡 분석 내용이 완전하지 않은 경우, 새로고침 버튼을 눌러주세요
          </p>
        </div>
        <div className="activity-content" id="strategy-content">
          <div className="loading-container">
            <div className="loading-spinner" />
            <p>학급 상황에 맞는 활동을 분석하고 있습니다...</p>
          </div>
        </div>
      </div>
    </div>
  );
}
