import React, { useCallback, useEffect, useState } from 'react';
import { AiConsentPanel } from '../ai-consent/AiConsentFields.jsx';
import { AiKeySettings } from './AiKeySettings.jsx';

function ConnectionStatus({ hasOwnKey, connected, consented }) {
  const needsConsent = consented ? '' : ' 아래에서 AI 사용에 동의하면 사용할 수 있습니다.';
  let message;
  if (hasOwnKey && connected) {
    message = `이미 관리자 API에 연결되어 있습니다. 하지만 선생님이 직접 입력한 API 키를 먼저 사용합니다. 키를 지우면 연결된 관리자 API를 사용합니다.${needsConsent}`;
  } else if (hasOwnKey) {
    message = `선생님이 직접 입력한 API 키를 사용합니다.${needsConsent}`;
  } else if (connected) {
    message = consented
      ? 'API가 자동으로 연결되어 있어 AI 분석 기능을 사용할 수 있습니다. 원하면 선생님의 API 키를 입력해 먼저 사용할 수 있습니다.'
      : `API가 자동으로 연결되어 있습니다.${needsConsent}`;
  } else {
    message = '자동으로 연결된 API가 없는 학급입니다. AI 분석 기능을 사용하려면 동의한 뒤 선생님의 API 키를 입력해야 합니다.';
  }
  const ok = consented && (hasOwnKey || connected);
  return <div className={ok ? 'stx-ai-result is-ok' : 'stx-note stx-note-warn'} role="status">{message}</div>;
}

// 교사의 AI 설정: 지금 쓰는 API 안내, 사용 동의, 선생님의 키
export function AiTeacherSettings({ apiKey, loadState, onAgree, onWithdraw, onSaveKey, testConnection }) {
  const [state, setState] = useState(null);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setState(await loadState());
      setFailed(false);
    } catch (error) {
      console.warn('AI 연결 상태 조회 실패:', error);
      setFailed(true);
    }
    // 화면을 다시 그릴 때마다 조회하지 않게 한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  if (failed) {
    return (
      <div className="stx-ai-result is-error" role="alert">
        AI 연결 상태를 불러오지 못했습니다. 새로고침한 뒤 다시 시도해주세요.
      </div>
    );
  }
  if (!state) return <p className="stx-field-hint">AI 연결 상태를 확인하는 중...</p>;

  const agree = async () => { await onAgree(); await refresh(); };
  const withdraw = async () => { await onWithdraw(); await refresh(); };
  const saveKey = async (key) => {
    const saved = await onSaveKey(key);
    if (saved) await refresh();
    return saved;
  };

  return (
    <>
      <ConnectionStatus {...state} />
      <div className="stx-sub">
        <p className="stx-sub-title">AI 사용 동의</p>
        <AiConsentPanel
          consented={state.consented}
          onAgree={agree}
          onWithdraw={withdraw}
          withdrawWarning="선생님과 우리 반 학생 모두 AI 기능을 사용할 수 없게 됩니다. 열려 있는 학생 화면에는 최대 5분 뒤 적용됩니다."
        />
      </div>
      <div className="stx-sub">
        <p className="stx-sub-title">선생님의 API 키 (선택)</p>
        <AiKeySettings
          apiKey={apiKey}
          onSave={saveKey}
          testConnection={testConnection}
          saveBlockedReason={state.consented ? '' : '먼저 위의 AI 사용 동의를 완료해주세요.'}
        />
      </div>
    </>
  );
}
