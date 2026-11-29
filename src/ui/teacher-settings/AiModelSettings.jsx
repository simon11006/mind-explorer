import React, { useEffect, useState } from 'react';
import { AI_PROVIDERS, isUsableApiKey } from '../../services/ai-gateway.js';

// 관리자가 Gemini와 OpenAI에서 사용할 모델을 정한다. 모든 교사와 학생에게 적용된다.
export function AiModelSettings({ loadModels, onSave, testConnection }) {
  const [models, setModels] = useState(null);
  const [testKey, setTestKey] = useState('');
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    loadModels().then(
      (loaded) => { if (active) setModels(loaded); },
      () => {
        // 불러오지 못한 채 저장하면 기존 설정을 덮어쓰므로 저장 버튼을 잠가 둔다.
        if (active) setResult({ ok: false, message: '모델 설정을 불러오지 못했습니다. 새로고침한 뒤 다시 시도해주세요.' });
      },
    );
    return () => { active = false; };
    // 설정 화면을 열 때 한 번만 불러온다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    setBusy('save');
    setResult(null);
    try {
      setModels(await onSave(models));
      setResult({ ok: true, message: '모델을 저장했습니다. 열려 있는 다른 화면에는 약 5분 안에 적용됩니다.' });
    } catch (error) {
      setResult({ ok: false, message: error.message || '모델을 저장하지 못했습니다.' });
    } finally {
      setBusy('');
    }
  };

  const test = async () => {
    if (!isUsableApiKey(testKey)) {
      setResult({ ok: false, message: '확인용 API 키를 띄어쓰기 없이 입력해주세요.' });
      return;
    }
    setBusy('test');
    setResult(null);
    try {
      const tested = await testConnection(testKey.trim(), models);
      setResult(tested.ok
        ? { ok: true, message: `${tested.model} 모델이 정상적으로 작동합니다. (응답 시간 ${tested.responseTime}ms)` }
        : { ok: false, message: `${tested.model}: ${tested.message}` });
    } finally {
      setBusy('');
    }
  };

  const disabled = !models || busy !== '';

  return (
    <div className="stx-sub">
      <p className="stx-sub-title">사용할 AI 모델</p>
      {Object.entries(AI_PROVIDERS).map(([id, { label, models: suggestions }]) => (
        <div className="stx-field" key={id}>
          <label htmlFor={`ai-model-${id}`}>{label} 모델</label>
          <div className="stx-field-control">
            <input
              type="text"
              id={`ai-model-${id}`}
              list={`ai-model-${id}-list`}
              value={models?.[id] || ''}
              disabled={disabled}
              placeholder={suggestions[0]}
              onChange={(event) => { setModels({ ...models, [id]: event.target.value }); setResult(null); }}
            />
            <datalist id={`ai-model-${id}-list`}>
              {suggestions.map((name) => <option key={name} value={name} />)}
            </datalist>
          </div>
        </div>
      ))}
      <p className="stx-field-hint">
        교사가 입력한 키에 맞는 모델이 사용되며, 교사는 모델을 바꿀 수 없습니다. 목록에 없는 모델은 이름을 직접 입력하세요.
        그림 검사도 있으므로 이미지를 읽을 수 있는 모델이어야 합니다. 모델마다 요금이 다릅니다.
      </p>

      <div className="stx-field">
        <label htmlFor="ai-model-test-key">확인용 API 키 (저장하지 않음)</label>
        <div className="stx-field-control">
          <input
            type="password"
            id="ai-model-test-key"
            value={testKey}
            autoComplete="off"
            placeholder="확인할 모델에 맞는 Gemini 또는 OpenAI 키"
            onChange={(event) => setTestKey(event.target.value)}
          />
        </div>
        <p className="stx-field-hint">저장하기 전에 입력한 모델이 작동하는지 확인합니다. 글로만 확인하므로, 그림을 읽는지는 확인하지 않습니다.</p>
      </div>

      {result ? (
        <div className={`stx-ai-result ${result.ok ? 'is-ok' : 'is-error'}`} role="status">{result.message}</div>
      ) : null}

      <div className="stx-actions">
        <button className="btn btn-secondary" type="button" onClick={test} disabled={disabled}>
          <i className="bx bx-test-tube" /> {busy === 'test' ? '확인 중...' : '모델 확인'}
        </button>
        <button className="btn btn-primary" type="button" onClick={save} disabled={disabled}>
          <i className="bx bx-save" /> {busy === 'save' ? '저장하는 중...' : '모델 저장'}
        </button>
      </div>
    </div>
  );
}
