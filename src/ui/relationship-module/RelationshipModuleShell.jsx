import React from 'react';

/*
 * index.html의 정적 #relationship-module 마크업을 그대로 옮긴 셸(PersonalityModuleShell과 동일 패턴).
 * relationship-module.js는 이 안의 id/class를 getElementById로 그대로 찾아 쓰므로 동작은
 * 바꾸지 않고 구조만 React가 그린다. 동적 영역(friends-container, complete-message,
 * result 내용)은 기존처럼 빈 채로 둔다.
 */

const CATEGORIES = [
  { emoji: '📚', key: 'modules.friendship.categories.study', text: '함께 공부하는 친구' },
  { emoji: '🎮', key: 'modules.friendship.categories.play', text: '함께 놀이하는 친구' },
  { emoji: '💪', key: 'modules.friendship.categories.support', text: '도움을 주는 친구' },
  { emoji: '👑', key: 'modules.friendship.categories.leader', text: '리더십 있는 친구' },
  { emoji: '🤝', key: 'modules.friendship.categories.trust', text: '신뢰할 수 있는 친구' },
  { emoji: '😔', key: 'modules.friendship.categories.avoid', text: '함께 하기 어려운 친구' },
];

export function RelationshipModuleShell() {
  return (
    <>
      {/* 교우관계지도 안내 화면 (성격돋보기와 동일한 구조) */}
      <div id="relationship-intro" className="module-content" style={{ padding: 20 }}>
        <div style={{ textAlign: 'center', margin: '0 0 20px 0' }}>
          <span style={{ fontSize: '3em' }}>🤝</span>
        </div>
        <h2 style={{ margin: '0 0 15px 0', textAlign: 'center' }} data-i18n="modules.friendship.intro.title">교우관계지도를
          탐험해보세요!</h2>
        <p style={{ margin: '0 0 8px 0', lineHeight: 1.4, textAlign: 'center' }} data-i18n="modules.friendship.intro.description1">이 검사는 우리 반 친구들과의 관계를 알아보는 특별한 시간이에요.</p>
        <p style={{ margin: '0 0 20px 0', lineHeight: 1.4, textAlign: 'center' }} data-i18n="modules.friendship.intro.description2">6가지 상황에서 함께하고 싶은 친구들을 선택하고, 나만의 관계 스타일을 발견해보세요!
        </p>

        <div className="example-box" style={{ padding: 15, margin: '15px 0' }}>
          <h3 style={{ margin: '0 0 10px 0' }} data-i18n="modules.friendship.intro.methodTitle">검사 방법</h3>
          <p style={{ margin: '0 0 6px 0', lineHeight: 1.4 }} data-i18n="modules.friendship.intro.methodDescription1">
            각 상황에 해당하는 친구들을 선택해주세요.</p>
          <p style={{ margin: '0 0 6px 0', lineHeight: 1.4 }} data-i18n="modules.friendship.intro.methodDescription2">
            해당하는 친구가 없다면 "없음"을 선택할 수 있습니다.</p>
          <p style={{ margin: '0 0 10px 0', lineHeight: 1.4 }} data-i18n="modules.friendship.intro.methodDescription3">정답은 없어요! 솔직한 마음으로 선택하면 돼요.</p>
          <div className="friendship-categories-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, margin: '15px 0' }}>
            {CATEGORIES.map((category) => (
              <div key={category.key} className="personality-option-btn" style={{ pointerEvents: 'none', padding: '8px 6px', textAlign: 'center', minHeight: 'auto' }}>
                <span className="option-emoji" style={{ fontSize: '1.2em', display: 'block', marginBottom: 3 }}>{category.emoji}</span>
                <span className="option-text" style={{ fontSize: '0.75em', lineHeight: 1.2 }} data-i18n={category.key}>{category.text}</span>
              </div>
            ))}
          </div>
        </div>

        <button id="start-relationship-test" className="btn" type="button" style={{ marginTop: 15 }} data-i18n="modules.friendship.intro.startButton">검사 시작하기</button>
      </div>

      {/* 교우관계지도 문항 화면 */}
      <div id="relationship-question" className="module-content hidden">
        <div className="relationship-container">
          <div className="relationship-progress-container">
            <div className="relationship-progress-track">
              <div id="relationship-progress-bar" className="relationship-progress-fill" />
            </div>
            <div className="relationship-progress-text">
              <span className="relationship-progress-label" data-i18n="modules.friendship.progress.label">진행률:</span>
              <span id="relationship-progress-percent">0% (1단계/6단계)</span>
            </div>
          </div>

          <div className="relationship-question-header">
            <h2 id="relationship-question-title">공부할 때 도움이 되는 친구</h2>
            <p id="relationship-question-description">숙제나 공부를 할 때 도움을 주거나 설명을 잘 해주는 친구를 선택해주세요. (최대 5명)</p>
            <p id="relationship-question-instruction">공부할 때 도움이 되고 함께 하면 좋을 친구들을 골라보세요!</p>
          </div>

          <div id="relationship-friends-container" />

          {/* 네비게이션 버튼 (숨김 - 인라인 버튼으로 대체) */}
          <div className="relationship-navigation" style={{ display: 'none' }}>
            <button id="prev-relationship-question" className="btn btn-secondary" type="button" data-i18n="modules.friendship.ui.previousButton">이전</button>
            <button id="next-relationship-question" className="btn" type="button" data-i18n="modules.friendship.ui.nextButton">다음</button>
            <button
              id="relationship-question-back-btn"
              className="btn btn-secondary"
              type="button"
              style={{ marginLeft: 'auto', backgroundColor: '#6c757d', color: 'white', fontSize: '0.9rem' }}
              data-i18n="modules.friendship.ui.backToDashboard"
            >
              대시보드로 돌아가기
            </button>
          </div>
        </div>
      </div>

      {/* 교우관계지도 완료 화면 */}
      <div id="relationship-complete" className="module-content hidden">
        <div className="relationship-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <div className="relationship-complete" style={{ width: '100%', maxWidth: 600 }}>
            <div id="relationship-complete-message" />
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}>
              <button
                id="show-relationship-result"
                className="btn"
                type="button"
                style={{ whiteSpace: 'nowrap', padding: '12px 24px', fontSize: 16 }}
                data-i18n="modules.relationship.complete.analyzeButton"
              >
                🔍 결과 분석 보기
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 교우관계지도 결과 화면 — 내용은 동적으로 로드됩니다 */}
      <div id="relationship-result" className="module-content hidden">
        <div className="relationship-container" />
      </div>
    </>
  );
}
