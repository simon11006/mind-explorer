import React from 'react';

export function EmotionSelectionScreen() {
  return (
    <div id="emotion-selection" className="module-content">
      <h2 data-i18n="emotion.selectEmotion">오늘의 대표적인 기분을 선택해주세요</h2>
      <div id="emotion-buttons" className="emotion-grid" />
    </div>
  );
}
