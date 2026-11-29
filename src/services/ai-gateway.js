/*
 * 앱의 모든 AI 요청이 지나가는 곳.
 *
 * 화면 코드는 모두 Gemini 형식으로 요청하고 Gemini 형식의 답을 읽는다(수정할 수 없는
 * relationship-report.js 포함). 여기서 API 키를 보고 서비스를 정해
 *  - Gemini 키면 관리자가 정한 Gemini 모델로 보내고,
 *  - OpenAI 키면 OpenAI 형식으로 바꿔 보낸 뒤 답을 다시 Gemini 형식으로 돌려준다.
 * 화면마다 따로 고치면 한 곳만 빠져도 OpenAI 키가 Google로 전송되므로 반드시 여기서만 처리한다.
 */
export const AI_PROVIDERS = {
  gemini: {
    label: 'Gemini',
    company: 'Google',
    keyUrl: 'https://aistudio.google.com/apikey',
    models: ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash'],
  },
  openai: {
    label: 'OpenAI (ChatGPT)',
    company: 'OpenAI',
    keyUrl: 'https://platform.openai.com/api-keys',
    models: ['gpt-6.1-terra', 'gpt-6-luna', 'gpt-6.2-sol'],
  },
};

const GEMINI_HOST = 'generativelanguage.googleapis.com';
const OPENAI_URL = 'https://api.openai.com/v1/responses';
const OPENAI_MIN_OUTPUT_TOKENS = 16;
// 생각하는 데 쓴 양도 답의 최대 길이에 포함된다. 화면 코드가 정한 길이는 답에만 쓰도록 여유를 더한다.
const THINKING_HEADROOM = 8000;
const MINIMAL_THINKING_HEADROOM = 1024;

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

// ── API 키 ───────────────────────────────────────────────────────────────

export function detectAiProvider(apiKey) {
  return clean(apiKey).startsWith('sk-') ? 'openai' : 'gemini';
}

// Gemini 키는 만든 시기에 따라 모양이 달라 앞 글자로 검사하지 않는다.
export function isUsableApiKey(apiKey) {
  const key = clean(apiKey);
  return key !== '' && !/\s/.test(key);
}

// 저장할 수 없으면 이유를, 괜찮으면 빈 글자를 돌려준다. 키를 비우는 것은 허용한다.
export function checkApiKey(provider, apiKey) {
  const key = clean(apiKey);
  if (!key) return '';
  if (!isUsableApiKey(key)) return 'API 키는 한 개만, 띄어쓰기 없이 입력해주세요.';
  if (detectAiProvider(key) === provider) return '';
  return provider === 'openai'
    ? 'OpenAI API 키는 "sk-"로 시작합니다. 키를 다시 확인해주세요.'
    : '입력한 값은 OpenAI API 키입니다. 위에서 OpenAI를 선택해주세요.';
}

// ── 공통 ─────────────────────────────────────────────────────────────────

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

async function readError(response) {
  const body = await response.clone().json().catch(() => null);
  return body?.error || {};
}

// ── Gemini ───────────────────────────────────────────────────────────────

function isGemini25(model) {
  return /^gemini-(1|2)(\.|-)/.test(model);
}

function thinkingLevelFor(model, budget) {
  if (budget > 0) return 'low';
  // Gemini 3.8 Flash와 Gemini 4는 minimal을 받지 않는다.
  return /^gemini-(3\.8|[4-9])/.test(model) ? 'low' : 'minimal';
}

function buildGeminiBody(body, model) {
  if (isGemini25(model)) return body;
  const { temperature, topP, topK, candidateCount, thinkingConfig, ...config } = body.generationConfig || {};
  const level = thinkingLevelFor(model, thinkingConfig?.thinkingBudget);
  if (config.maxOutputTokens) {
    config.maxOutputTokens += level === 'minimal' ? MINIMAL_THINKING_HEADROOM : THINKING_HEADROOM;
  }
  return { ...body, generationConfig: { ...config, thinkingConfig: { thinkingLevel: level } } };
}

async function callGemini({ apiKey, model, body, signal, fetchImpl }) {
  const send = (payload) => fetchImpl(`https://${GEMINI_HOST}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(payload),
    signal,
  });

  const payload = buildGeminiBody(body, model);
  const response = await send(payload);
  if (response.status !== 400 || !payload.generationConfig?.thinkingConfig) return response;
  const { message = '' } = await readError(response);
  if (!/thinking/i.test(message)) return response;
  const { thinkingConfig, ...generationConfig } = payload.generationConfig;
  return send({ ...payload, generationConfig });
}

// ── OpenAI ───────────────────────────────────────────────────────────────

function toOpenAiPart(part, isAssistant) {
  if (typeof part.text === 'string') {
    return { type: isAssistant ? 'output_text' : 'input_text', text: part.text };
  }
  const image = part.inline_data || part.inlineData;
  if (!image || isAssistant) return null;
  return {
    type: 'input_image',
    image_url: `data:${image.mime_type || image.mimeType};base64,${image.data}`,
    detail: 'auto',
  };
}

function buildOpenAiBody(body, model, effort) {
  const config = body.generationConfig || {};
  const system = body.systemInstruction || body.system_instruction;
  const instructions = (system?.parts || []).map(({ text }) => text).filter(Boolean);
  if (config.responseMimeType === 'application/json') {
    // OpenAI의 JSON 전용 설정은 배열로 된 답을 막으므로 쓰지 않고 말로 요청한다.
    instructions.push('요청한 JSON만 출력하세요. 설명이나 코드 블록 표시(```)를 덧붙이지 마세요.');
  }

  const request = {
    model,
    input: (body.contents || []).map(({ role, parts = [] }) => {
      const isAssistant = role === 'model';
      return {
        role: isAssistant ? 'assistant' : 'user',
        content: parts.map((part) => toOpenAiPart(part, isAssistant)).filter(Boolean),
      };
    }),
    store: false, // 답을 나중에 다시 불러오려고 저장하지 않게 한다(데이터 무보관 설정과는 다르다).
  };
  if (instructions.length > 0) request.instructions = instructions.join('\n\n');
  if (effort) request.reasoning = { effort };
  if (config.maxOutputTokens) {
    const headroom = effort && effort !== 'none' ? THINKING_HEADROOM : 0;
    request.max_output_tokens = Math.max(OPENAI_MIN_OUTPUT_TOKENS, config.maxOutputTokens + headroom);
  }
  return request;
}

function stripCodeFence(text) {
  const match = text.trim().match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i);
  return match ? match[1].trim() : text;
}

function toGeminiResponse(data, wantsJson) {
  const parts = (data.output || [])
    .filter(({ type }) => type === 'message')
    .flatMap(({ content }) => content || []);
  const text = parts.filter(({ type }) => type === 'output_text').map((part) => part.text || '').join('');
  const reason = data.incomplete_details?.reason;
  const refused = reason === 'content_filter' || (!text && parts.some(({ type }) => type === 'refusal'));

  const candidate = { finishReason: 'STOP', index: 0 };
  if (refused) candidate.finishReason = 'SAFETY';
  else if (reason === 'max_output_tokens') candidate.finishReason = 'MAX_TOKENS';
  if (text && !refused) {
    candidate.content = { role: 'model', parts: [{ text: wantsJson ? stripCodeFence(text) : text }] };
  }
  return { candidates: [candidate] };
}

function isEffortError({ param, message }) {
  return /reasoning/i.test(param || '') || /reasoning/i.test(message || '');
}

async function callOpenAi({ apiKey, model, body, signal, fetchImpl, workingEfforts }) {
  const send = (effort) => fetchImpl(OPENAI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(buildOpenAiBody(body, model, effort)),
    signal,
  });

  // 모델마다 받는 값이 달라, 생각 설정 때문에 거절됐을 때만 다음 값으로 다시 요청한다.
  const alwaysThinks = /^gpt-6(\.\d+)?-astra|^gpt-6\.[12]-sol/.test(model);
  const defaults = alwaysThinks ? ['low', null] : ['none', 'low', null];
  const efforts = workingEfforts.has(model) ? [workingEfforts.get(model)] : defaults;

  let response;
  let error = {};
  for (const effort of efforts) {
    response = await send(effort);
    if (response.ok) {
      workingEfforts.set(model, effort);
      const wantsJson = body.generationConfig?.responseMimeType === 'application/json';
      return jsonResponse(toGeminiResponse(await response.json(), wantsJson));
    }
    error = await readError(response);
    if (response.status !== 400 || !isEffortError(error)) break;
  }

  // 오류 글에 키의 일부가 들어 있을 수 있어 가린다.
  const message = String(error.message || `OpenAI 오류 (${response.status})`).replace(/sk-[^\s'"]+/g, 'sk-***');
  return jsonResponse({
    error: { code: response.status, message, status: error.code || error.type || 'OPENAI_ERROR' },
  }, response.status);
}

// ── fetch 대신 쓰는 함수 ────────────────────────────────────────────────

function parseAiUrl(input) {
  const href = typeof input === 'string' ? input : input?.url || input?.href;
  if (!href || !href.includes(GEMINI_HOST)) return null;
  try {
    const url = new URL(href);
    return url.hostname === GEMINI_HOST ? url : null;
  } catch {
    return null;
  }
}

const BLOCKED_MESSAGES = {
  'no-consent': 'AI 사용 동의가 필요합니다. 선생님이 설정의 ‘AI 연동’에서 동의해야 합니다.',
  'no-key': 'AI를 사용하려면 API 키가 필요합니다. 선생님이 설정의 ‘AI 연동’에서 API 키를 입력해야 합니다.',
  'no-user': 'AI를 사용하려면 로그인해야 합니다.',
  error: 'AI 사용 동의와 API 키를 확인하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해주세요.',
};

/*
 * getAccess: 로그인한 사용자가 쓸 키를 { status, apiKey }로 돌려준다(ai-access-repository.js).
 * status가 'ready'가 아니면 학생 정보를 보내지 않는다. 생략하면 요청에 적힌 키를 쓴다(연결 확인용).
 */
export function createAiFetch({ fetchImpl, getModels, getAccess, onBlocked }) {
  const workingEfforts = new Map();

  return async function aiFetch(input, init) {
    const url = parseAiUrl(input);
    if (!url) return fetchImpl(input, init);

    const isRequest = typeof Request !== 'undefined' && input instanceof Request;
    const headers = new Headers(init?.headers || (isRequest ? input.headers : undefined));
    const requestKey = clean(url.searchParams.get('key') || headers.get('x-goog-api-key'));
    if (!url.pathname.endsWith(':generateContent')) {
      if (detectAiProvider(requestKey) === 'openai') throw new Error('OpenAI API 키로는 이 기능을 사용할 수 없습니다.');
      return fetchImpl(input, init);
    }

    const rawBody = init?.body ?? (isRequest ? await input.clone().text() : '{}');
    const access = getAccess ? await getAccess() : { status: 'ready', apiKey: requestKey };
    if (access.status !== 'ready') {
      const message = BLOCKED_MESSAGES[access.status] || BLOCKED_MESSAGES.error;
      onBlocked?.(message);
      return jsonResponse({ error: { code: 403, message, status: 'AI_BLOCKED' } }, 403);
    }

    const models = await getModels();
    const { apiKey } = access;
    const provider = detectAiProvider(apiKey);
    const request = {
      apiKey,
      model: models[provider],
      body: JSON.parse(rawBody),
      signal: init?.signal || (isRequest ? input.signal : undefined),
      fetchImpl,
    };
    return provider === 'openai' ? callOpenAi({ ...request, workingEfforts }) : callGemini(request);
  };
}

// ── 연결 확인 ───────────────────────────────────────────────────────────

function explainError(status, error) {
  if (error.status === 'insufficient_quota') return '사용할 수 있는 금액이 없습니다. 결제 정보와 사용 한도를 확인해주세요.';
  if (status === 404 || /model/i.test(error.status || '')) return '설정된 AI 모델을 사용할 수 없습니다. 관리자에게 모델 설정 확인을 요청해주세요.';
  if (status === 400) return 'API 키가 잘못되었거나 AI 모델에서 요청을 처리할 수 없습니다. 키와 모델을 확인해주세요.';
  if (status === 401) return '잘못된 API 키입니다. 키를 다시 확인해주세요.';
  if (status === 403) return 'API 키에 사용 권한이 없습니다. 키를 만든 곳에서 권한을 확인해주세요.';
  if (status === 429) return '사용 한도를 넘었습니다. 잠시 후 다시 시도하거나 사용 한도를 확인해주세요.';
  if (status >= 500) return 'AI 서비스가 잠시 불안정합니다. 잠시 후 다시 시도해주세요.';
  return `AI 연결에 실패했습니다. (오류 ${status})`;
}

// 학생 정보 없이 짧은 문장만 보내 확인한다.
export async function testAiConnection({ apiKey, models, fetchImpl = globalThis.fetch.bind(globalThis) }) {
  const provider = detectAiProvider(apiKey);
  const info = { provider, model: models[provider] };
  const startedAt = Date.now();
  try {
    const aiFetch = createAiFetch({ fetchImpl, getModels: async () => models });
    const response = await aiFetch(`https://${GEMINI_HOST}/v1beta/models/test:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': clean(apiKey) },
      body: JSON.stringify({
        contents: [{ parts: [{ text: '연결 확인입니다. "확인"이라고만 답해주세요.' }] }],
        generationConfig: { maxOutputTokens: 50, thinkingConfig: { thinkingBudget: 0 } },
      }),
    });
    if (!response.ok) {
      return { ...info, ok: false, message: explainError(response.status, await readError(response)) };
    }
    const data = await response.json();
    if (!data.candidates?.[0]?.content?.parts?.some(({ text }) => text)) {
      return { ...info, ok: false, message: 'AI가 답을 보내지 않았습니다. 잠시 후 다시 시도해주세요.' };
    }
    return { ...info, ok: true, responseTime: Date.now() - startedAt };
  } catch (error) {
    console.warn('AI 연결 확인 실패:', error);
    return { ...info, ok: false, message: 'AI 서비스에 연결하지 못했습니다. 인터넷 연결을 확인해주세요.' };
  }
}
