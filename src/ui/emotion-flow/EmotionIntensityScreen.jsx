import React from 'react';
import { EmotionSelected } from './EmotionSelected.jsx';
import { INTENSITY_LEVELS } from './intensity-state.js';

export function EmotionIntensityScreen() {
  return (
    <div id="emotion-intensity" className="module-content hidden">
      <div className="emotion-flow-header">
        <div className="emotion-flow-step">2 / 3</div>
        <div>
          <p className="emotion-flow-eyebrow">Intensity Check</p>
          <h2>선택한 감정의 강도를 선택하세요</h2>
          <p className="emotion-flow-subtitle">마음이 어느 정도 크게 느껴지는지 손가락으로 부드럽게 맞춰보세요.</p>
        </div>
      </div>
      <div className="emotion-step-body emotion-step-body-intensity">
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
            {INTENSITY_LEVELS.map((level) => (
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
      </div>
      <button id="intensity-next-btn" className="btn" data-i18n="common.next" type="button">다음</button>
    </div>
  );
}
