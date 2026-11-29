import React, { useState } from 'react';
import { AI_CONSENT_ITEMS, AI_CONSENT_LINKS, AI_CONSENT_NOTICE } from '../../data/ai-consent.js';
import './ai-consent.css';

export function isAllAgreed(agreed) {
  return AI_CONSENT_ITEMS.every(({ id }) => agreed.includes(id));
}

// 동의 내용과 체크 칸. 미리 체크해 두지 않으며, 한 번에 모두 체크하는 칸도 두지 않는다.
export function AiConsentFields({ agreed, onChange, disabled = false }) {
  const toggle = (id, checked) => {
    onChange(checked ? [...agreed, id] : agreed.filter((item) => item !== id));
  };

  return (
    <div className="ai-consent">
      <dl className="ai-consent-notice">
        {AI_CONSENT_NOTICE.map(({ title, text }) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <p className="ai-consent-links">
        {AI_CONSENT_LINKS.map(({ label, url }) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">{label}</a>
        ))}
      </p>
      {AI_CONSENT_ITEMS.map(({ id, text }) => (
        <label key={id} className="ai-consent-item">
          <input
            type="checkbox"
            checked={agreed.includes(id)}
            disabled={disabled}
            onChange={(event) => toggle(id, event.target.checked)}
          />
          <span><strong>[필수]</strong> {text}</span>
        </label>
      ))}
    </div>
  );
}

// 동의 내용, 체크 칸, 동의 버튼. children에는 다른 버튼을 넣을 수 있다.
export function AiConsentForm({ onAgree, children }) {
  const [agreed, setAgreed] = useState([]);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async () => {
    setSaving(true);
    setFailed(false);
    try {
      await onAgree();
    } catch (error) {
      console.warn('AI 사용 동의 저장 실패:', error);
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AiConsentFields agreed={agreed} onChange={setAgreed} disabled={saving} />
      {failed ? <p className="ai-consent-error" role="alert">동의를 저장하지 못했습니다. 다시 시도해주세요.</p> : null}
      <div className="ai-consent-actions">
        {children}
        <button className="btn btn-primary" type="button" onClick={submit} disabled={saving || !isAllAgreed(agreed)}>
          {saving ? '저장하는 중...' : '동의하기'}
        </button>
      </div>
    </>
  );
}

// 설정 화면에서 쓰는 동의 칸. 동의한 뒤에는 철회 버튼을 보여 준다.
export function AiConsentPanel({ consented, onAgree, onWithdraw, withdrawWarning }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!consented) return <AiConsentForm onAgree={onAgree} />;

  const withdraw = async () => {
    if (!window.confirm(`AI 사용 동의를 철회하시겠습니까?\n\n${withdrawWarning}`)) return;
    setBusy(true);
    setFailed(false);
    try {
      await onWithdraw();
    } catch (error) {
      console.warn('AI 사용 동의 철회 실패:', error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <p className="ai-consent-done">AI 사용에 동의했습니다.</p>
      <details className="ai-consent-details">
        <summary>동의한 내용 보기</summary>
        <AiConsentFields agreed={AI_CONSENT_ITEMS.map(({ id }) => id)} onChange={() => {}} disabled />
      </details>
      {failed ? <p className="ai-consent-error" role="alert">동의를 철회하지 못했습니다. 다시 시도해주세요.</p> : null}
      <div className="ai-consent-actions">
        <button className="btn btn-secondary" type="button" onClick={withdraw} disabled={busy}>
          {busy ? '처리하는 중...' : '동의 철회'}
        </button>
      </div>
    </>
  );
}
