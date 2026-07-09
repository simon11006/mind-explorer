import React from 'react';
import { EmotionSelected } from './EmotionSelected.jsx';

export function EmotionReasonScreen() {
  return (
    <div id="emotion-reason" className="module-content hidden">
      <div className="emotion-flow-header">
        <div className="emotion-flow-step">3 / 3</div>
        <div>
          <p className="emotion-flow-eyebrow">Story Note</p>
          <h2 data-i18n="emotion.reason">왜 그런 기분이 드는지 적어보세요</h2>
          <p className="emotion-flow-subtitle">짧게 써도 괜찮아요. 오늘 있었던 일과 마음이 이어진 부분을 남겨보세요.</p>
        </div>
      </div>
      <div className="emotion-step-body emotion-step-body-reason">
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
      </div>
      <button id="submit-emotion" className="btn" data-i18n="emotion.save" type="button">기록하기</button>
    </div>
  );
}
