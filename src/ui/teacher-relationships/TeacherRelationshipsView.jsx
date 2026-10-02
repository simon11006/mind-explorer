import React, { useEffect } from 'react';
import { RelationshipNetworkPanel } from './RelationshipNetworkPanel.jsx';
import { GroupFormationControls } from './GroupFormationControls.jsx';
import { watchGroupCompatibility } from './group-compatibility-badges.js';
import { loadClassPersonalityScores } from './class-personality.js';
import { watchDisplayedGroupings } from '../teacher-relationship/group-regeneration.js';

// 교사 학급 정보 — classic이 세팅하는 전역(TeacherDashboard.teacherInfo)에서 읽는다.
// (app-classic import는 테스트 환경에서 부작용이 커서 피한다.)
function getTeacherClassInfo() {
  if (typeof window === 'undefined') return null;
  return window.TeacherDashboard?.teacherInfo || null;
}

function polishStudentRelationshipDetailModal() {
  if (typeof document === 'undefined') return;

  const modal = document.getElementById('student-relationship-detail-modal');
  if (!modal) return;

  modal.classList.add('relationship-detail-modal-polished');
  modal.style.setProperty('padding', '24px', 'important');
  modal.style.setProperty('overflow', 'hidden', 'important');

  const modalContainer = modal.querySelector('.modal-container');
  if (modalContainer) {
    modalContainer.classList.add('relationship-detail-modal-panel');
    modalContainer.style.setProperty('max-width', '920px', 'important');
    modalContainer.style.setProperty('width', 'min(92vw, 920px)', 'important');
    modalContainer.style.setProperty('max-height', 'calc(100vh - 48px)', 'important');
    modalContainer.style.setProperty('overflow', 'hidden', 'important');
    modalContainer.style.setProperty('display', 'flex', 'important');
    modalContainer.style.setProperty('flex-direction', 'column', 'important');
    modalContainer.style.setProperty('border-radius', '10px', 'important');
  }

  const modalContent = modal.querySelector('.modal-content');
  if (modalContent) {
    modalContent.classList.add('relationship-detail-modal-scroll');
    modalContent.style.setProperty('flex', '1 1 auto');
    modalContent.style.setProperty('align-self', 'stretch', 'important');
    modalContent.style.setProperty('width', '100%', 'important');
    modalContent.style.setProperty('max-width', 'none', 'important');
    modalContent.style.setProperty('min-height', '0');
    modalContent.style.setProperty('margin', '0', 'important');
    modalContent.style.setProperty('box-sizing', 'border-box', 'important');
    modalContent.style.setProperty('overflow-y', 'auto', 'important');
    modalContent.style.setProperty('padding', '26px 32px 32px', 'important');
  }

  const closeButton = modal.querySelector('.modal-close');
  if (closeButton) {
    closeButton.setAttribute('type', 'button');
    closeButton.setAttribute('aria-label', '닫기');
    closeButton.setAttribute('title', '닫기');
  }
}

function RelationshipDetailModalPolisher() {
  useEffect(() => {
    polishStudentRelationshipDetailModal();

    if (typeof MutationObserver === 'undefined') return undefined;

    const observer = new MutationObserver(() => {
      polishStudentRelationshipDetailModal();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, []);

  return null;
}

// 모둠 카드가 그려질 때마다(새로 만들든 저장된 추천을 불러오든) 제목 옆에 궁합 점수를 붙인다.
function GroupCompatibilityWatcher() {
  useEffect(() => {
    const container = document.getElementById('group-guide-content');
    const stopBadges = watchGroupCompatibility(container, undefined, () => loadClassPersonalityScores(getTeacherClassInfo()));
    // 보여 준 배치를 기억해 둔다 → '모둠 생성'을 다시 누르면 이것들과 다른 배치를 만든다.
    const stopHistory = watchDisplayedGroupings(container);
    return () => { stopBadges(); stopHistory(); };
  }, []);
  return null;
}

export function TeacherRelationshipsView({
  needsFilter = false,
  onMonthChange = () => window.onRelationshipMonthChange?.(),
  onGenerateAIAnalysis = () => window.generateAIComprehensiveAnalysis?.(true),
  onGenerateGroups = (manualConfig) => window.generateGroupsWithAI?.(true, manualConfig),
  onGenerateRoleGuide = () => window.generateAIRoleGuideWithOptions?.(),
  onGenerateActivityGuide = () => window.generateAIActivityGuide?.(document.getElementById('activity-guide-content'), true),
}) {
  if (needsFilter) {
    return (
      <div className="relationship-container" style={{ minHeight: 'calc(100vh - 250px)' }}>
        <div className="analysis-header teacher-header-unified app-shell__teacher-header">
          <div className="header-content">
            <div className="title-section">
              <h2 className="page-title">
                <i className="bx bx-network-chart" /> 교우관계 분석
              </h2>
              <p className="page-subtitle">학급의 교우관계를 체계적으로 분석하고 관리합니다</p>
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
    <div className="relationship-container" style={{ minHeight: 'calc(100vh - 250px)', width: '100%', maxWidth: 'none' }}>
      <RelationshipDetailModalPolisher />
      <div className="analysis-header teacher-header-unified app-shell__teacher-header">
        <div className="header-content">
          <div className="title-section">
            <h2 className="page-title">
              <i className="bx bx-network-chart" /> 교우관계 분석
            </h2>
            <p className="page-subtitle">학급의 교우관계를 체계적으로 분석하고 관리합니다</p>
          </div>
          <div className="month-selector">
            <label htmlFor="relationship-month-select">조회월 선택:</label>
            <select id="relationship-month-select" onChange={onMonthChange}>
            </select>
          </div>
        </div>
      </div>

      <div className="tab-main-content" style={{ width: '100%', maxWidth: 'none', opacity: 1, visibility: 'visible' }}>
        <div className="monthly-test-status-bottom" id="monthly-test-status-bottom" style={{ marginBottom: 16 }} />

        <div className="relationship-stats-section section-card" style={{ marginTop: 16 }}>
          <div id="relationship-statistics">
            <div className="analysis-loading">
              <div className="loading-spinner">
                <i className="bx bx-loader-alt bx-spin" />
              </div>
              <p>교우관계 통계를 계산하고 있습니다...</p>
            </div>
          </div>
        </div>

        <div className="section-card" style={{ marginTop: 8 }}>
          <div className="section-header">
            <h3 className="section-title">
              <i className="bx bx-brain" /> AI 기반 종합 분석
            </h3>
            <button className="btn btn-primary btn-sm" type="button" onClick={onGenerateAIAnalysis}>
              <i className="bx bx-refresh" /> 재생성
            </button>
          </div>
          {/* 초기 상태는 로딩 스피너가 아니라 중립 안내다. classic(relationship-classic.js)이
              캐시/생성 결과로 이 컨테이너를 채우고, 실제 생성 중에는 그 코드가 스스로 스피너를
              띄운다. 예전엔 초기값이 스피너라 classic이 채우지 못하는 경로(종합 분석 캐시 없음
              등)에서 "계속 분석 중"으로 멈춰 보였다(2026-07-13 수정). */}
          <div id="ai-comprehensive-analysis">
            <div style={{ textAlign: 'center', padding: 40, color: '#6b7280', background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8 }}>
              <i className="bx bx-brain" style={{ fontSize: 32, marginBottom: 12, color: '#9ca3af' }} />
              <h4 style={{ marginBottom: 8, color: '#374151' }}>AI 기반 종합 분석</h4>
              <p style={{ margin: '0 0 16px 0', fontSize: 14 }}>학급 전체의 교우관계를 AI가 종합적으로 분석해드립니다.</p>
              <p style={{ margin: 0, fontSize: 13, color: '#9ca3af' }}>우측 상단의 <strong>재생성</strong> 버튼을 눌러 분석을 시작하세요.</p>
            </div>
          </div>
        </div>

        {/* 월별 관계망(소시오그램) 분석 — 자체 데이터 로딩/월 선택(React 소유) */}
        <div style={{ marginTop: 8 }}>
          <RelationshipNetworkPanel classInfo={getTeacherClassInfo()} />
        </div>

        <div className="rankings-section section-card" style={{ marginTop: 24 }}>
          <div className="section-header">
            <h3 className="section-title">
              <i className="bx bx-trophy" /> 주제별 학생 선택 순위
            </h3>
            <div className="section-actions">
              <span className="section-description">각 영역에서 학생들이 선택한 친구들의 순위를 확인합니다</span>
            </div>
          </div>
          <div className="rankings-content">
            <div id="student-rankings" className="rankings-container" />
          </div>
        </div>
      </div>

      <div className="detailed-analysis-section">
        <div className="section attention-overview-section">
          <h2 className="section-title">
            <i className="bx bx-shield-alt-2" /> 주의깊게 살펴볼 영역
          </h2>
          <div className="attention-analysis-container">
            <div className="attention-summary-grid">
              <div className="attention-summary-card high-priority">
                <div className="attention-header">
                  <div className="attention-icon" aria-hidden="true">
                    <i className="bx bx-user-x" />
                  </div>
                  <div className="attention-info">
                    <h4>사회적 고립 위험</h4>
                    <div className="attention-summary">
                      <span className="attention-count" id="isolated-count">-</span>명{' '}
                      <span className="attention-desc">| 긍정적 관계에서 선택받지 못한 학생</span>
                    </div>
                    <div className="student-list-inline" id="isolated-students-list" />
                  </div>
                </div>
              </div>

              <div className="attention-summary-card medium-priority">
                <div className="attention-header">
                  <div className="attention-icon" aria-hidden="true">
                    <i className="bx bx-link" />
                  </div>
                  <div className="attention-info">
                    <h4>과도한 의존 관계</h4>
                    <div className="attention-summary">
                      <span className="attention-count" id="dependency-count">-</span>명{' '}
                      <span className="attention-desc">| 특정 친구에게만 의존하는 패턴</span>
                    </div>
                    <div className="student-list-inline" id="dependency-students-list" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="section">
          <h2 className="section-title">
            <i className="bx bx-bulb" /> 교육적 활용 가이드
          </h2>
          <div className="guide-containers">
            <div className="guide-container group-formation-guide">
              <div className="guide-header">
                <h3>
                  <i className="bx bx-group" /> AI 모둠 구성 추천
                </h3>
              </div>
              <div className="group-formation-settings">
                <GroupFormationControls onGenerate={onGenerateGroups} />
              </div>
              <p className="group-compat-note">
                <strong>궁합 점수</strong> = <strong>관계 궁합 × 60%</strong>(서로 고른 친구 짝이 많을수록 높고, 같이 놀고 싶지 않다고 한 짝은 0점)
                {' '}+ <strong>성격 궁합 × 40%</strong>(성격돋보기 결과로 본 함께 활동하기 잘 맞는 정도).
                예: 관계 67점, 성격 71점이면 67 × 0.6 + 71 × 0.4 = 69점. 점수에 마우스를 올리면 계산 근거를 볼 수 있어요.
                {' '}<strong>모둠 생성</strong>을 다시 누르면 같은 조건을 지키는 다른 모둠을 보여 줍니다.
              </p>
              <div className="guide-content" id="group-guide-content" />
              <GroupCompatibilityWatcher />
            </div>

            <div className="guide-container">
              <div className="guide-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0 }}>
                    <i className="bx bx-user-check" /> AI 역할 분담 가이드 (교우관계 및 성격 고려)
                  </h3>
                  <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>
                    <span style={{ fontWeight: 600, color: '#059669' }}>★★★ 최우선</span> ·{' '}
                    <span style={{ fontWeight: 600, color: '#d97706' }}>★★☆ 권장</span> ·{' '}
                    <span style={{ fontWeight: 600, color: '#dc2626' }}>★☆☆ 적합</span>
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 20 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#6b7280', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    <input type="checkbox" id="consider-learning-level" defaultChecked style={{ margin: 0, cursor: 'pointer' }} />
                    <span>학습수준 고려</span>
                  </label>
                  <button className="btn btn-primary btn-sm" type="button" onClick={onGenerateRoleGuide}>
                    <i className="bx bx-refresh" /> 생성
                  </button>
                </div>
              </div>
              <div className="guide-content" id="role-guide-content" />
            </div>

            <div className="guide-container">
              <div className="guide-header">
                <h3>
                  <i className="bx bx-heart" /> 관계 개선 방안
                </h3>
                <button
                  className="btn btn-primary btn-sm"
                  type="button"
                  onClick={onGenerateActivityGuide}
                >
                  <i className="bx bx-refresh" /> 생성
                </button>
              </div>
              <div className="guide-content" id="activity-guide-content" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
