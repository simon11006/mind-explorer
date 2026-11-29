import React, { useEffect, useState } from 'react';
import {
  AI_MODEL_CATALOG, AI_PRICES_CHECKED_AT, formatPrice, getModelPrice,
} from '../../data/ai-model-catalog.js';
import { DEFAULT_AI_MODELS } from '../../data/ai-models-repository.js';
import { AI_PROVIDERS, isUsableApiKey } from '../../services/ai-gateway.js';

const CUSTOM = 'custom';

function isListed(provider, model) {
  return AI_MODEL_CATALOG[provider].models.some(({ id }) => id === model);
}

function PriceTable({ provider }) {
  const { company } = AI_PROVIDERS[provider];
  const { models, priceUrl } = AI_MODEL_CATALOG[provider];
  return (
    <div className="stx-ai-prices">
      <table>
        <caption>
          {company} 모델 요금 (100만 토큰 기준) · <a href={priceUrl} target="_blank" rel="noreferrer">공식 요금표</a>
        </caption>
        <thead>
          <tr><th scope="col">모델</th><th scope="col">입력</th><th scope="col">출력</th><th scope="col">참고</th></tr>
        </thead>
        <tbody>
          {models.map((model) => {
            const { input, output } = getModelPrice(model);
            const notes = [model.id === DEFAULT_AI_MODELS[provider] ? '기본 모델 · 가장 저렴' : '', model.note];
            return (
              <tr key={model.id}>
                <th scope="row">{model.id}</th>
                <td>{formatPrice(input)}</td>
                <td>{formatPrice(output)}</td>
                <td>{notes.filter(Boolean).join(' · ')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// 요금을 보고 고르거나, 목록에 없는 모델 이름을 직접 입력한다.
function ModelField({ provider, value, disabled, onChange }) {
  const [custom, setCustom] = useState(false);
  const { label } = AI_PROVIDERS[provider];
  const isCustom = custom || (value !== '' && !isListed(provider, value));
  const id = `ai-model-${provider}`;

  const select = (next) => {
    setCustom(next === CUSTOM);
    onChange(next === CUSTOM ? '' : next);
  };

  return (
    <>
      <div className="stx-field">
        <label htmlFor={id}>{label} 모델</label>
        <div className="stx-field-control">
          <select id={id} value={isCustom ? CUSTOM : value} disabled={disabled} onChange={(event) => select(event.target.value)}>
            {value === '' && !isCustom ? <option value="">불러오는 중...</option> : null}
            {AI_MODEL_CATALOG[provider].models.map((model) => {
              const { input, output } = getModelPrice(model);
              return (
                <option key={model.id} value={model.id}>
                  {`${model.id} (입력 ${formatPrice(input)} / 출력 ${formatPrice(output)})`}
                </option>
              );
            })}
            <option value={CUSTOM}>다른 모델 직접 입력</option>
          </select>
        </div>
      </div>
      {isCustom ? (
        <div className="stx-field">
          <label htmlFor={`${id}-custom`}>{label} 직접 입력</label>
          <div className="stx-field-control">
            <input
              type="text"
              id={`${id}-custom`}
              value={value}
              disabled={disabled}
              placeholder="공식 문서에 적힌 모델 이름"
              onChange={(event) => { setCustom(true); onChange(event.target.value); }}
            />
          </div>
          <p className="stx-field-hint">
            목록에 없는 모델입니다. 공식 문서에서 요금, 종료 예정일, 이미지를 읽을 수 있는지 확인해주세요.
          </p>
        </div>
      ) : null}
      <PriceTable provider={provider} />
    </>
  );
}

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
      <p className="stx-field-hint">
        사용하는 키에 맞는 모델이 적용되며, 교사는 모델을 바꿀 수 없습니다. 그림 검사도 있으므로 이미지를 읽을 수 있는
        모델이어야 합니다. 아래 목록의 모델은 모두 이미지를 읽을 수 있습니다.
      </p>
      {Object.keys(AI_PROVIDERS).map((provider) => (
        <ModelField
          key={provider}
          provider={provider}
          value={models?.[provider] || ''}
          disabled={disabled}
          onChange={(value) => { setModels({ ...models, [provider]: value }); setResult(null); }}
        />
      ))}
      <div className="stx-note">
        <strong>요금 보는 방법</strong>
        <ul>
          <li>요금은 {AI_PRICES_CHECKED_AT}에 확인한 표준 요금이며 자동으로 바뀌지 않습니다. 실제 요금은 공식 요금표에서 확인해주세요. 세금과 환율에 따라 결제 금액이 달라질 수 있습니다.</li>
          <li><strong>토큰</strong>은 AI가 글과 그림을 처리하는 단위입니다. <strong>입력</strong>은 AI에 보내는 글과 그림, <strong>출력</strong>은 AI의 답입니다. AI가 생각하는 데 쓴 토큰도 출력 요금에 포함됩니다.</li>
          <li>토큰당 요금이 저렴해도 그림 크기나 답의 길이에 따라 실제 비용은 달라질 수 있습니다.</li>
          <li><strong>Gemini 무료 사용 주의:</strong> Google은 무료로 사용할 때 보낸 내용을 제품 개선에 사용할 수 있다고 안내합니다. 실제 학생 정보에는 무료 사용 키를 쓰지 마세요.</li>
        </ul>
      </div>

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
