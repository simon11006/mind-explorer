import React from 'react';

export function EmotionRecommendationScreen() {
  return (
    <div id="emotion-recommendation" className="module-content hidden">
      <h2 data-i18n="emotion.recordSuccess">감정이 성공적으로 기록되었어요!</h2>
      <div className="recommendation-container" id="recommendation-content" />
      <div className="recommendation-actions">
        <button id="try-recommendations" className="btn" data-i18n="emotion.confirmed" type="button">확인했어요</button>
        <button id="need-more-help" className="btn btn-secondary" data-i18n="emotion.needHelp" type="button">다른 도움이 필요해요</button>
      </div>
    </div>
  );
}
