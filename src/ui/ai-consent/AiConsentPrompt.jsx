import React from 'react';
import { AiConsentForm } from './AiConsentFields.jsx';

// API 키나 관리자 연결이 있지만 아직 동의하지 않은 교사에게 로그인한 뒤 한 번 보여 준다.
export function AiConsentPrompt({ onAgree, onClose }) {
  const agree = async () => {
    await onAgree();
    onClose();
  };

  return (
    <div className="ai-consent-backdrop">
      <div className="ai-consent-dialog" role="dialog" aria-modal="true" aria-labelledby="ai-consent-title">
        <h2 id="ai-consent-title">AI 사용 동의</h2>
        <p>
          우리 반에서 AI 분석 기능을 사용하려면 동의가 필요합니다. 동의하기 전에는 학생 정보를 AI로 보내지 않습니다.
          설정의 ‘AI 연동’에서 나중에 동의할 수도 있습니다.
        </p>
        <AiConsentForm onAgree={agree}>
          <button className="btn btn-secondary" type="button" onClick={onClose}>나중에 하기</button>
        </AiConsentForm>
      </div>
    </div>
  );
}
