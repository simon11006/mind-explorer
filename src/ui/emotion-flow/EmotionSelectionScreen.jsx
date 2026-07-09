import React from 'react';

export function EmotionSelectionScreen() {
  return (
    <div id="emotion-selection" className="module-content">
      <div className="emotion-flow-header">
        <div className="emotion-flow-step">1 / 3</div>
        <div>
          <p className="emotion-flow-eyebrow">Emotion Compass</p>
          <h2 data-i18n="emotion.selectEmotion">오늘의 대표적인 기분을 선택해주세요</h2>
          <p className="emotion-flow-subtitle">먼저 마음의 가족을 고르고, 지금 마음과 가장 가까운 단어를 찾아보세요.</p>
        </div>
      </div>
      <div id="emotion-buttons" className="emotion-grid" />
    </div>
  );
}
