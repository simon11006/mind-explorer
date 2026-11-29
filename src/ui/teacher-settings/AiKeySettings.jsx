import React, { useState } from 'react';
import { AI_PROVIDERS, checkApiKey, detectAiProvider } from '../../services/ai-gateway.js';

/*
 * AI 키 설정(교사와 관리자가 함께 쓴다). Gemini와 OpenAI 중 하나를 고르고 키도 하나만 저장한다.
 * 저장된 키를 보고 어느 서비스인지 알 수 있어, 키 두 개가 함께 저장될 수 없다.
 * 모델은 관리자만 정하므로 여기에는 모델 설정을 넣지 않는다.
 */
export function AiKeySettings({
  apiKey = '', onSave, testConnection, saveBlockedReason = '', id = 'settings-api-key',
  hint = 'API 키는 한 개만 저장되고, AI 모델은 관리자가 정합니다.',
}) {
  const [savedKey, setSavedKey] = useState(apiKey);
  const [provider, setProvider] = useState(detectAiProvider(apiKey));
  const [value, setValue] = useState(apiKey);
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState(null);

  const { label, company, keyUrl } = AI_PROVIDERS[provider];
  const switching = savedKey !== '' && detectAiProvider(savedKey) !== provider;

  const selectProvider = (next) => {
    setProvider(next);
    setValue(savedKey && detectAiProvider(savedKey) === next ? savedKey : '');
    setResult(null);
  };

  const findProblem = (key, required) => {
    if (!key && required) return `${label} API 키를 입력해주세요.`;
    return checkApiKey(provider, key);
  };

  const save = async () => {
    const key = value.trim();
    // 다른 서비스로 바꾸는 중에는 빈 칸을 저장해 쓰던 키를 실수로 지우지 않게 한다.
    const problem = findProblem(key, switching) || (key ? saveBlockedReason : '');
    if (problem) {
      setResult({ ok: false, message: problem });
      return;
    }
    setBusy('save');
    setResult(null);
    try {
      if (await onSave(key)) {
        setSavedKey(key);
        setValue(key);
      }
    } finally {
      setBusy('');
    }
  };

  const test = async () => {
    const key = value.trim();
    const problem = findProblem(key, true);
    if (problem) {
      setResult({ ok: false, message: problem });
      return;
    }
    setBusy('test');
    setResult(null);
    try {
      const tested = await testConnection(key);
      setResult(tested.ok
        ? { ok: true, message: `API 키가 정상적으로 작동합니다. (응답 시간 ${tested.responseTime}ms)` }
        : tested);
    } finally {
      setBusy('');
    }
  };

  return (
    <>
      <fieldset className="stx-ai-providers">
        <legend>사용할 AI (하나만 선택)</legend>
        {Object.entries(AI_PROVIDERS).map(([providerId, item]) => (
          <label key={providerId} className={`stx-ai-provider${provider === providerId ? ' is-selected' : ''}`}>
            <input
              type="radio"
              name={`${id}-provider`}
              value={providerId}
              checked={provider === providerId}
              disabled={busy !== ''}
              onChange={() => selectProvider(providerId)}
            />
            <span>{item.label}</span>
          </label>
        ))}
      </fieldset>

      <div className="stx-field">
        <label htmlFor={id}>{label} API 키</label>
        <div className="stx-field-control">
          <input
            type="password"
            id={id}
            value={value}
            autoComplete="off"
            placeholder="API 키를 입력하세요"
            onChange={(event) => { setValue(event.target.value); setResult(null); }}
          />
        </div>
        <p className="stx-field-hint">
          {hint}{' '}
          <a href={keyUrl} target="_blank" rel="noreferrer">{company}에서 키 만들기</a>
        </p>
      </div>

      {switching ? (
        <div className="stx-note">
          새 키를 저장하기 전까지 지금 쓰는 {AI_PROVIDERS[detectAiProvider(savedKey)].label} 키를 계속 사용합니다.
          새 키를 저장하면 기존 키는 삭제됩니다.
        </div>
      ) : null}

      {provider === 'openai' ? (
        <div className="stx-note stx-note-warn">
          <strong>초등학생의 개인정보를 보내기 전에 꼭 확인하세요.</strong>
          <p>
            OpenAI는 만 13세 미만이거나 그 나라에서 스스로 동의할 수 있는 나이보다 어린 사용자의 개인정보를 처리하려면,
            먼저 <strong>데이터 무보관(Zero Data Retention)</strong>을 적용하라고 안내합니다. 이 설정은 앱에서 켤 수
            없으므로 OpenAI에서 적용 여부를 확인하고, 학교의 개인정보 처리 절차와 보호자 동의 내용도 확인해주세요.{' '}
            <a
              href="https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance"
              target="_blank"
              rel="noreferrer"
            >
              OpenAI 안내 보기
            </a>
          </p>
        </div>
      ) : null}

      {result ? (
        <div className={`stx-ai-result ${result.ok ? 'is-ok' : 'is-error'}`} role="status">{result.message}</div>
      ) : null}

      <div className="stx-actions">
        <button className="btn btn-secondary" type="button" onClick={test} disabled={busy !== ''}>
          <i className="bx bx-test-tube" /> {busy === 'test' ? '확인 중...' : '테스트'}
        </button>
        <button className="btn btn-primary" type="button" onClick={save} disabled={busy !== ''}>
          <i className="bx bx-key" /> {busy === 'save' ? '저장하는 중...' : '저장'}
        </button>
      </div>
    </>
  );
}
