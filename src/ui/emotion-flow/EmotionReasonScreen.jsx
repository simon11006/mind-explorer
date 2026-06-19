import React from 'react';
import { EmotionSelected } from './EmotionSelected.jsx';

export function EmotionReasonScreen() {
  return (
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
  );
}
