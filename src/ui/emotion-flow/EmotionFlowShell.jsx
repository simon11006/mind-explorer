import React from 'react';

const intensityLevels = [
  { value: 1, label: '조금' },
  { value: 2, label: '약간' },
  { value: 3, label: '보통' },
  { value: 4, label: '많이' },
  { value: 5, label: '아주 많이' },
];

const counselingTopics = [
  ['감정문제', 'emotion.counseling.topics.감정문제', '감정 문제'],
  ['친구관계', 'emotion.counseling.topics.친구관계', '친구 관계'],
  ['학업어려움', 'emotion.counseling.topics.학업어려움', '학업 어려움'],
  ['가족문제', 'emotion.counseling.topics.가족문제', '가족 문제'],
  ['진로상담', 'emotion.counseling.topics.진로상담', '진로 상담'],
  ['기타', 'emotion.counseling.topics.기타', '기타'],
];

function EmotionSelected({ iconId, textId, text }) {
  return (
    <div className="emotion-selected">
      <div id={iconId} className="emotion-large-icon">😊</div>
      <p id={textId}>{text}</p>
    </div>
  );
}

export function EmotionFlowShell() {
  return (
    <>
      <div id="emotion-selection" className="module-content">
        <h2 data-i18n="emotion.selectEmotion">오늘의 대표적인 기분을 선택해주세요</h2>
        <div id="emotion-buttons" className="emotion-grid" />
      </div>

      <div id="emotion-intensity" className="module-content hidden">
        <h2>선택한 감정의 강도를 선택하세요</h2>
        <EmotionSelected iconId="selected-emotion-icon" textId="selected-emotion-text" text="행복" />
        <div className="intensity-selection">
          <div className="intensity-labels">
            <div className="intensity-label" data-i18n="emotion.intensityLabels.weak">약함</div>
            <div className="intensity-label" data-i18n="emotion.intensityLabels.strong">강함</div>
          </div>
          <div className="intensity-slider-container">
            <input type="range" min="1" max="5" defaultValue="3" className="intensity-slider" id="intensity-slider" />
          </div>
          <div className="intensity-numbers">
            {intensityLevels.map((level) => (
              <span className="intensity-number" data-value={level.value} key={level.value}>
                <span className="intensity-num-digit">{level.value}</span>
                <span className="intensity-num-label">{level.label}</span>
              </span>
            ))}
          </div>
          <div className="intensity-description">
            <span data-i18n="emotion.intensity">강도</span>: <span id="intensity-text">보통</span>
          </div>
        </div>
        <div className="intensity-preview-container">
          <div id="intensity-preview" />
        </div>
        <button id="intensity-next-btn" className="btn" data-i18n="common.next" type="button">다음</button>
      </div>

      <div id="emotion-reason" className="module-content hidden">
        <h2 data-i18n="emotion.reason">왜 그런 기분이 드는지 적어보세요</h2>
        <EmotionSelected iconId="reason-emotion-icon" textId="reason-emotion-text" text="행복 (강도: 3)" />
        <div className="common-reasons-wrapper">
          <h3 data-i18n="emotion.reasonInstruction">다음 중에서 선택하거나 직접 자세히 적어보세요</h3>
          <div id="common-reasons" className="common-reasons" />
        </div>
        <div className="form-group">
          <textarea
            id="emotion-reason-input"
            rows="5"
            data-i18n-placeholder="emotion.reasonPlaceholder"
            placeholder="여기에 감정과 관련된 일들을 자세히 적어주세요. 마음의 짐을 덜어내듯 편하게 써보세요."
          />
        </div>
        <button id="submit-emotion" className="btn" data-i18n="emotion.save" type="button">기록하기</button>
      </div>

      <div id="emotion-recommendation" className="module-content hidden">
        <h2 data-i18n="emotion.recordSuccess">감정이 성공적으로 기록되었습니다</h2>
        <div className="recommendation-container" id="recommendation-content" />
        <div className="recommendation-actions">
          <button id="try-recommendations" className="btn" data-i18n="emotion.confirmed" type="button">확인했어요</button>
          <button id="need-more-help" className="btn btn-secondary" data-i18n="emotion.needHelp" type="button">다른 도움이 필요해요</button>
        </div>
      </div>

      <div id="counseling-options" className="module-content hidden">
        <h2 data-i18n="emotion.counseling.title">어떤 도움이 필요하신가요?</h2>
        <div className="counseling-buttons">
          <button id="teacher-counseling" className="btn counseling-btn" type="button">
            <i className="bx bxs-user" />
            <span data-i18n="emotion.counseling.teacher">담임선생님과 상담</span>
          </button>
          <button id="ai-counseling" className="btn counseling-btn" type="button">
            <i className="bx bx-bot" />
            <span data-i18n="emotion.counseling.aiCounselor">AI 마음톡톡이와 대화하기</span>
          </button>
          <button id="goto-board" className="btn counseling-btn" type="button">
            <i className="bx bxs-message-dots" />
            <span data-i18n="emotion.counseling.worryBoard">고민 망원경에 글쓰기</span>
          </button>
          <button id="check-meal" className="btn counseling-btn" type="button">
            <i className="bx bx-restaurant" />
            <span>오늘 급식 확인하기</span>
          </button>
        </div>

        <div id="counseling-topics" className="counseling-topics hidden">
          <h3 data-i18n="emotion.counseling.selectTopic">상담 주제를 선택해주세요</h3>
          <div className="topic-grid">
            {counselingTopics.map(([topic, i18nKey, label]) => (
              <button className="topic-btn" data-topic={topic} data-i18n={i18nKey} key={topic} type="button">
                {label}
              </button>
            ))}
          </div>
          <button id="submit-counseling" className="btn" data-i18n="emotion.counseling.submit" type="button">상담 요청하기</button>
        </div>
      </div>

      <div id="meal-check-screen" className="module-content hidden">
        <div className="meal-header">
          <button className="back-btn" type="button" onClick={() => window.showEmotionContent?.('counseling-options')}>
            <i className="bx bx-arrow-back" />
            <span>돌아가기</span>
          </button>
          <h2>🍽️ 오늘의 급식</h2>
          <p id="meal-school-subtitle">학교 급식 메뉴를 확인하세요</p>
        </div>

        <div className="meal-loading" id="meal-loading" style={{ display: 'none' }}>
          <div className="meal-spinner" />
          <p>급식 메뉴를 불러오고 있습니다...</p>
        </div>

        <div className="meal-date-nav" id="meal-date-nav" style={{ display: 'none' }}>
          <button className="meal-date-btn" type="button" onClick={() => window.changeMealDate?.(-1)}>
            <i className="bx bx-chevron-left" />
          </button>
          <span id="meal-date-label" />
          <button className="meal-date-btn" type="button" onClick={() => window.changeMealDate?.(1)}>
            <i className="bx bx-chevron-right" />
          </button>
        </div>

        <div className="meal-results" id="meal-results" style={{ display: 'none' }}>
          <div className="meal-header-with-school" id="meal-header-with-school" />
          <div className="meal-cards-container" id="meal-cards-container" />
          <div className="allergy-info-card" id="allergy-info-card" style={{ display: 'none' }}>
            <h4>알레르기 유발 식재료 번호</h4>
            <div className="allergy-grid" id="allergy-grid" />
          </div>
        </div>

        <div className="meal-no-data" id="meal-no-data" style={{ display: 'none' }}>
          <div className="no-data-icon">🍽️</div>
          <h3>급식 정보를 찾을 수 없습니다</h3>
          <p>주말이나 공휴일, 방학 기간에는 급식이 제공되지 않을 수 있습니다.</p>
        </div>
      </div>

      <div id="ai-chat-modal" className="module-content hidden">
        <div className="chat-header">
          <div className="chat-counselor-info">
            <div className="counselor-avatar">💬</div>
            <div className="counselor-details">
              <h3 data-i18n="aiChat.counselorName">AI 마음톡톡이</h3>
              <p data-i18n="aiChat.counselorDesc">언제든지 당신의 이야기를 들어드려요</p>
            </div>
          </div>
          <button id="close-ai-chat" className="btn-close" data-i18n-title="aiChat.close" title="대화 종료" type="button">
            <i className="bx bx-x" />
          </button>
        </div>

        <div className="chat-container">
          <div id="chat-messages" className="chat-messages" />
          <div className="chat-input-container">
            <div className="chat-input-wrapper">
              <textarea
                id="chat-input"
                placeholder="마음톡톡이에게 하고 싶은 말을 자유롭게 적어보세요..."
                data-i18n-placeholder="aiChat.inputPlaceholder"
                rows="2"
              />
              <button id="send-message" className="btn-send" data-i18n-title="aiChat.send" title="전송" type="button">
                <i className="bx bx-send" />
              </button>
            </div>
          </div>
        </div>

        <div className="chat-notice">
          <p data-i18n="aiChat.notice">AI 마음톡톡이는 상담을 도와줄 수 있으며, 마음 이야기에 집중합니다.</p>
        </div>
      </div>

      <div className="module-footer">
        <button id="emotion-back-btn" className="btn btn-secondary" data-i18n="emotion.ui.backToDashboard" type="button">
          돌아가기
        </button>
      </div>
    </>
  );
}
