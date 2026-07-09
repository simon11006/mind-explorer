import React from 'react';

export function EmotionRecommendationScreen() {
  return (
    <div id="emotion-recommendation" className="module-content hidden">
      <div className="emotion-flow-header emotion-flow-header-complete">
        <div className="emotion-flow-step">완료</div>
        <div>
          <p className="emotion-flow-eyebrow">Compass Saved</p>
          <h2 data-i18n="emotion.recordSuccess">감정이 성공적으로 기록되었어요!</h2>
          <p className="emotion-flow-subtitle">오늘 마음을 잘 살펴봤어요. 지금 나에게 도움이 될 활동을 확인해보세요.</p>
        </div>
      </div>
      <div className="recommendation-container emotion-step-body" id="recommendation-content" />
      <div className="recommendation-actions">
        <button id="try-recommendations" className="btn" data-i18n="emotion.confirmed" type="button">확인했어요</button>
        <button id="need-more-help" className="btn btn-secondary" data-i18n="emotion.needHelp" type="button">다른 도움이 필요해요</button>
      </div>
    </div>
  );
}
