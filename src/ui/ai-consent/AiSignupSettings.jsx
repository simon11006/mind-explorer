import React, { useEffect, useState } from 'react';
import { createAiConsent } from '../../data/ai-consent.js';
import { AI_PROVIDERS, checkApiKey } from '../../services/ai-gateway.js';
import { AiConsentFields, isAllAgreed } from './AiConsentFields.jsx';

const EMPTY = { provider: 'gemini', apiKey: '', agreed: [] };
let current = EMPTY; // 지금 열려 있는 가입 창의 입력값

// 가입할 때 저장할 키와 동의 기록. 가입할 수 없으면 problem에 이유를 담는다.
export function readSignupAi(place) {
  const { provider, agreed } = current;
  const apiKey = current.apiKey.trim();
  const allAgreed = isAllAgreed(agreed);
  let problem = checkApiKey(provider, apiKey);
  if (!problem && apiKey && !allAgreed) {
    problem = 'API 키를 저장하려면 AI 사용 동의 항목을 모두 확인해주세요.\nAI를 나중에 사용하려면 API 키를 비워두세요.';
  }
  return { apiKey, consent: allAgreed ? createAiConsent(place) : null, problem };
}

// 회원가입 창의 AI 설정. 키는 선택사항이지만, 키를 입력하면 AI 사용에 동의해야 한다.
export function AiSignupSettings() {
  const [form, setForm] = useState(EMPTY);
  const { label, company, keyUrl } = AI_PROVIDERS[form.provider];

  const update = (changes) => {
    current = { ...form, ...changes };
    setForm(current);
  };

  useEffect(() => {
    current = EMPTY;
    return () => { current = EMPTY; };
  }, []);

  return (
    <div className="ai-signup">
      <h4>AI 분석 설정 <span>(선택사항)</span></h4>
      <p>
        API 키를 입력하지 않아도 가입할 수 있습니다. 관리자가 API를 연결한 학급은 키가 없어도 AI를 사용할 수 있고,
        연결하지 않은 학급은 선생님의 API 키가 필요합니다. 키를 입력하면 그 키를 먼저 사용합니다.
        키와 동의는 가입한 뒤 설정에서 추가하거나 바꿀 수 있습니다.
      </p>

      <fieldset className="ai-signup-providers">
        <legend>사용할 AI (하나만 선택)</legend>
        {Object.entries(AI_PROVIDERS).map(([id, item]) => (
          <label key={id}>
            <input
              type="radio"
              name="signup-ai-provider"
              checked={form.provider === id}
              onChange={() => update({ provider: id, apiKey: '' })}
            />
            <span>{item.label}</span>
          </label>
        ))}
      </fieldset>

      <label className="ai-signup-key" htmlFor="modal-reg-teacher-api-key">{label} API 키 (선택)</label>
      <input
        type="password"
        id="modal-reg-teacher-api-key"
        className="ai-signup-input"
        value={form.apiKey}
        autoComplete="off"
        placeholder="입력하지 않아도 됩니다"
        onChange={(event) => update({ apiKey: event.target.value })}
      />
      <p><a href={keyUrl} target="_blank" rel="noreferrer">{company}에서 키 만들기</a></p>

      <h4>AI 사용 동의 <span>{form.apiKey.trim() ? '(키를 저장하려면 필요)' : '(AI를 사용할 때 필요)'}</span></h4>
      <p>동의하지 않아도 가입할 수 있지만, 동의하기 전에는 AI 기능을 사용할 수 없습니다.</p>
      <AiConsentFields agreed={form.agreed} onChange={(agreed) => update({ agreed })} />
    </div>
  );
}
