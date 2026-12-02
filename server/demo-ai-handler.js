import { createAiFetch, detectAiProvider } from '../src/services/ai-gateway.js';
import { DEFAULT_AI_MODELS, isValidModelName } from '../src/data/ai-models-repository.js';
import { isAiConsentValid } from '../src/data/ai-consent.js';

const SETTINGS_URL = 'https://firestore.googleapis.com/v1/projects/reademotion-916b4/databases/(default)/documents/system/';
const MAX_BODY_BYTES = 5 * 1024 * 1024;

function decode(field) {
  if (!field) return null;
  if ('stringValue' in field) return field.stringValue;
  if ('booleanValue' in field) return field.booleanValue;
  if ('integerValue' in field) return Number(field.integerValue);
  if ('arrayValue' in field) return (field.arrayValue.values || []).map(decode);
  if ('mapValue' in field) return Object.fromEntries(Object.entries(field.mapValue.fields || {}).map(([k, v]) => [k, decode(v)]));
  return null;
}

// 운영 학교·학생·교사 문서는 읽거나 쓰지 않는다. 관리자 AI 설정 두 문서만 읽는다.
export async function loadDemoAiSettings(fetchImpl = globalThis.fetch) {
  const read = async (name) => {
    const response = await fetchImpl(SETTINGS_URL + name);
    if (response.status === 404) return {};
    if (!response.ok) throw new Error('AI 설정을 읽지 못했습니다.');
    return decode({ mapValue: { fields: (await response.json()).fields } });
  };
  const [shared, savedModels] = await Promise.all([read('aiSharedKey'), read('aiModels')]);
  const models = Object.fromEntries(Object.entries(DEFAULT_AI_MODELS).map(([provider, model]) => [provider, isValidModelName(savedModels[provider]) ? savedModels[provider] : model]));
  const apiKey = typeof shared.apiKey === 'string' ? shared.apiKey.trim() : '';
  const status = !isAiConsentValid(shared.consent) ? 'no-consent' : apiKey ? 'ready' : 'no-key';
  return { apiKey, models, status };
}

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const errorResponse = (message, status) => json({ error: { code: status, message, status: 'DEMO_AI_ERROR' } }, status);

export function createDemoAiHandler({ fetchImpl = globalThis.fetch, loadSettings = () => loadDemoAiSettings(fetchImpl) } = {}) {
  return async (request) => {
    if (!['GET', 'POST'].includes(request.method)) return errorResponse('지원하지 않는 요청입니다.', 405);
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return errorResponse('체험 화면에서 다시 요청해 주세요.', 403);
    try {
      const settings = await loadSettings();
      const { status, apiKey, models } = settings;
      const provider = detectAiProvider(apiKey);
      if (request.method === 'GET') return json({ status, provider, model: models[provider] });
      if (status !== 'ready') return errorResponse(status === 'no-key' ? '관리자 API 키가 등록되지 않았습니다.' : '관리자의 AI 사용 동의가 필요합니다.', 503);
      if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) return errorResponse('그림 파일이 너무 큽니다.', 413);
      const raw = await request.text();
      if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return errorResponse('그림 파일이 너무 큽니다.', 413);
      let body;
      try { body = JSON.parse(raw); } catch (_) { return errorResponse('분석 요청 형식이 올바르지 않습니다.', 400); }
      if (!Array.isArray(body?.contents) || !body.contents.length) return errorResponse('분석할 내용이 없습니다.', 400);
      // 기존 기능의 출력 길이는 유지하면서 지나치게 큰 임의 요청만 제한한다.
      body.generationConfig = { ...body.generationConfig, maxOutputTokens: Math.min(16000, Math.max(50, Number(body.generationConfig?.maxOutputTokens) || 4000)) };
      const callAi = createAiFetch({ fetchImpl, getModels: async () => models, getAccess: async () => ({ status: 'ready', apiKey }) });
      const response = await callAi('https://generativelanguage.googleapis.com/v1beta/models/demo:generateContent', {
        method: 'POST', body: JSON.stringify(body), signal: request.signal,
      });
      if (!response.ok) return errorResponse(`실제 AI 분석에 실패했습니다. 관리자 API 연결과 사용 한도를 확인해 주세요. (${response.status})`, response.status);
      return json(await response.json());
    } catch (_) {
      return errorResponse('체험 AI에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 502);
    }
  };
}
