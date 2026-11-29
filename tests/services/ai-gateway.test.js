import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  AI_PROVIDERS, checkApiKey, createAiFetch, detectAiProvider, isUsableApiKey, testAiConnection,
} from '../../src/services/ai-gateway.js';

const GEMINI = (model = 'gemini-2.5-flash', key = 'AIza-test') => (
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`
);
const OPENAI_KEY = 'sk-proj-test';
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const openAiAnswer = (text, extra = {}) => json({
  status: 'completed',
  output: [
    { type: 'reasoning', summary: [] },
    { type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] },
  ],
  ...extra,
});
const geminiAnswer = () => json({ candidates: [{ content: { parts: [{ text: '답' }] } }] });
const request = (generationConfig = {}, extra = {}) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ contents: [{ parts: [{ text: '질문' }] }], generationConfig, ...extra }),
});

let network;
let models;
const create = () => createAiFetch({ fetchImpl: network, getModels: async () => models });
const sent = (index = 0) => {
  const [url, init] = network.mock.calls[index];
  return { url: String(url), headers: new Headers(init.headers), body: JSON.parse(init.body), init };
};

beforeEach(() => {
  network = vi.fn();
  models = { gemini: 'gemini-3.5-flash-lite', openai: 'gpt-6.1-terra' };
});

describe('API 키 구분', () => {
  it('OpenAI 키와 Gemini 키를 구분한다', () => {
    expect(detectAiProvider('sk-proj-abc')).toBe('openai');
    expect(detectAiProvider(' sk-abc ')).toBe('openai');
    expect(detectAiProvider('AIzaSyabc')).toBe('gemini');
    // 2026년 5월부터 새로 만든 Gemini 키는 AIza로 시작하지 않을 수 있다.
    expect(detectAiProvider('AQ.abc')).toBe('gemini');
  });

  it('빈 값이나 공백이 섞인 값은 키로 쓰지 않는다', () => {
    [undefined, null, '', '  ', 'AIza abc', 'sk-a\nsk-b'].forEach((key) => expect(isUsableApiKey(key)).toBe(false));
    ['AIzaSyabc', 'AQ.abc', ' sk-abc '].forEach((key) => expect(isUsableApiKey(key)).toBe(true));
  });

  it('선택한 서비스와 다른 키는 저장하지 못하게 이유를 알려 준다', () => {
    expect(checkApiKey('gemini', 'AIzaSyabc')).toBe('');
    expect(checkApiKey('openai', 'sk-abc')).toBe('');
    expect(checkApiKey('gemini', '')).toBe('');
    expect(checkApiKey('gemini', 'sk-abc')).toContain('OpenAI');
    expect(checkApiKey('openai', 'AIzaSyabc')).toContain('sk-');
    expect(checkApiKey('gemini', 'AIza sk-abc')).toContain('한 개');
  });
});

describe('Gemini 요청', () => {
  it('화면 코드에 적힌 모델 대신 관리자가 정한 모델을 쓰고, 키는 주소에 남기지 않는다', async () => {
    models.gemini = 'gemini-2.5-flash';
    network.mockResolvedValue(geminiAnswer());
    await create()(GEMINI('old-model'), request({ temperature: 0.7, topK: 40, thinkingConfig: { thinkingBudget: 0 } }));
    const { url, headers, body } = sent();
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent');
    expect(headers.get('x-goog-api-key')).toBe('AIza-test');
    expect(body.generationConfig).toEqual({ temperature: 0.7, topK: 40, thinkingConfig: { thinkingBudget: 0 } });
  });

  it('Gemini 3 이후 모델에는 쓸 수 없는 설정을 빼고 생각 단계를 가장 낮춘다', async () => {
    network.mockImplementation(async () => geminiAnswer());
    await create()(GEMINI(), request({
      temperature: 0.7, topP: 0.9, topK: 40, maxOutputTokens: 1000, responseMimeType: 'application/json',
      thinkingConfig: { thinkingBudget: 0 },
    }));
    const { generationConfig } = sent().body;
    expect(generationConfig).toMatchObject({
      responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'minimal' },
    });
    expect(generationConfig).not.toHaveProperty('temperature');
    expect(generationConfig).not.toHaveProperty('topP');
    expect(generationConfig).not.toHaveProperty('topK');
    // 생각에 쓰는 양 때문에 답이 중간에서 잘리지 않게 여유를 둔다.
    expect(generationConfig.maxOutputTokens).toBeGreaterThan(1000);

    models.gemini = 'gemini-3.8-flash';
    await create()(GEMINI(), request({ thinkingConfig: { thinkingBudget: 0 } }));
    expect(sent(1).body.generationConfig.thinkingConfig).toEqual({ thinkingLevel: 'low' });
  });

  it('모델이 생각 단계를 받지 않으면 빼고 한 번 더 요청한다', async () => {
    network.mockResolvedValueOnce(json({ error: { message: 'thinking_level is not supported' } }, 400))
      .mockResolvedValueOnce(geminiAnswer());
    const response = await create()(GEMINI(), request());
    expect(response.ok).toBe(true);
    expect(sent(1).body.generationConfig).not.toHaveProperty('thinkingConfig');
  });

  it('다른 오류는 그대로 돌려주고 다시 요청하지 않는다', async () => {
    network.mockResolvedValue(json({ error: { message: 'API key not valid' } }, 400));
    const response = await create()(GEMINI(), request());
    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toContain('API key not valid');
    expect(network).toHaveBeenCalledTimes(1);
  });
});

describe('OpenAI 요청', () => {
  it('OpenAI 키는 절대 Google로 보내지 않고 관리자가 정한 모델로 OpenAI에 요청한다', async () => {
    network.mockResolvedValue(openAiAnswer('안녕'));
    const response = await create()(GEMINI('gemini-2.5-flash', OPENAI_KEY), request({
      temperature: 0.7, maxOutputTokens: 1000, thinkingConfig: { thinkingBudget: 0 },
    }));
    expect(network.mock.calls.every(([url]) => !String(url).includes('google'))).toBe(true);
    const { url, headers, body } = sent();
    expect(url).toBe('https://api.openai.com/v1/responses');
    expect(headers.get('authorization')).toBe(`Bearer ${OPENAI_KEY}`);
    expect(body).toMatchObject({
      model: 'gpt-6.1-terra',
      input: [{ role: 'user', content: [{ type: 'input_text', text: '질문' }] }],
      reasoning: { effort: 'none' },
      max_output_tokens: 1000,
      store: false,
    });
    expect(body).not.toHaveProperty('temperature');
    const data = await response.json();
    expect(data.candidates[0]).toMatchObject({ content: { parts: [{ text: '안녕' }] }, finishReason: 'STOP' });
  });

  it('그림, 이전 대화, 시스템 안내를 OpenAI 형식으로 바꾼다', async () => {
    network.mockResolvedValue(openAiAnswer('좋아요'));
    await create()(GEMINI('m', OPENAI_KEY), request({}, {
      systemInstruction: { parts: [{ text: '친절하게' }] },
      contents: [
        { role: 'user', parts: [{ text: '그림이에요' }, { inline_data: { mime_type: 'image/jpeg', data: 'AAAA' } }] },
        { role: 'model', parts: [{ text: '잘 봤어요' }] },
        { role: 'user', parts: [{ inlineData: { mimeType: 'image/png', data: 'BBBB' } }] },
      ],
    }));
    const { body } = sent();
    expect(body.instructions).toContain('친절하게');
    expect(body.input).toEqual([
      {
        role: 'user',
        content: [
          { type: 'input_text', text: '그림이에요' },
          { type: 'input_image', image_url: 'data:image/jpeg;base64,AAAA', detail: 'auto' },
        ],
      },
      { role: 'assistant', content: [{ type: 'output_text', text: '잘 봤어요' }] },
      { role: 'user', content: [{ type: 'input_image', image_url: 'data:image/png;base64,BBBB', detail: 'auto' }] },
    ]);
  });

  it('JSON을 요청하면 배열도 받을 수 있게 하고, 코드 블록 표시는 없앤다', async () => {
    network.mockResolvedValue(openAiAnswer('```json\n["질문1"]\n```'));
    const response = await create()(GEMINI('m', OPENAI_KEY), request({ responseMimeType: 'application/json' }));
    const { body } = sent();
    expect(body.instructions).toContain('JSON');
    expect(body).not.toHaveProperty('text');
    expect((await response.json()).candidates[0].content.parts[0].text).toBe('["질문1"]');
  });

  it('JSON을 요청하지 않으면 답을 바꾸지 않는다', async () => {
    network.mockResolvedValue(openAiAnswer('```js\ncode\n```'));
    const response = await create()(GEMINI('m', OPENAI_KEY), request());
    expect((await response.json()).candidates[0].content.parts[0].text).toBe('```js\ncode\n```');
  });

  it('모델이 생각 설정을 받지 않으면 값을 바꿔 다시 요청하고 다음부터 기억한다', async () => {
    const unsupported = () => json({ error: { message: 'Unsupported value', param: 'reasoning.effort' } }, 400);
    models.openai = 'some-model';
    network.mockResolvedValueOnce(unsupported()).mockResolvedValueOnce(unsupported())
      .mockImplementation(async () => openAiAnswer('답'));
    const aiFetch = create();
    const config = { maxOutputTokens: 500, thinkingConfig: { thinkingBudget: 0 } };
    expect((await aiFetch(GEMINI('m', OPENAI_KEY), request(config))).ok).toBe(true);
    expect(sent(0).body.reasoning).toEqual({ effort: 'none' });
    expect(sent(1).body.reasoning).toEqual({ effort: 'low' });
    expect(sent(1).body.max_output_tokens).toBeGreaterThan(500);
    expect(sent(2).body).not.toHaveProperty('reasoning');
    await aiFetch(GEMINI('m', OPENAI_KEY), request(config));
    expect(network).toHaveBeenCalledTimes(4);
    expect(sent(3).body).not.toHaveProperty('reasoning');
  });

  it('생각을 끌 수 없는 모델은 처음부터 낮은 단계로 요청하고, 답이 잘리지 않게 여유를 둔다', async () => {
    models.openai = 'gpt-6.2-sol';
    network.mockResolvedValue(openAiAnswer('답'));
    await create()(GEMINI('m', OPENAI_KEY), request({ maxOutputTokens: 500 }));
    expect(sent().body.reasoning).toEqual({ effort: 'low' });
    expect(sent().body.max_output_tokens).toBeGreaterThan(500);
  });

  it('너무 작은 답 길이는 OpenAI가 허용하는 최솟값으로 맞춘다', async () => {
    network.mockResolvedValue(openAiAnswer('답'));
    await create()(GEMINI('m', OPENAI_KEY), request({ maxOutputTokens: 10 }));
    expect(sent().body.max_output_tokens).toBe(16);
  });

  it('길이 때문에 끊긴 답과 거절한 답을 화면 코드가 알 수 있게 돌려준다', async () => {
    const call = async (body) => {
      network.mockResolvedValueOnce(json(body));
      const response = await create()(GEMINI('m', OPENAI_KEY), request());
      return (await response.json()).candidates[0];
    };
    const message = (content) => [{ type: 'message', content: [content] }];
    expect(await call({
      status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' },
      output: message({ type: 'output_text', text: '중간까지' }),
    })).toMatchObject({ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '중간까지' }] } });
    const refused = await call({ status: 'completed', output: message({ type: 'refusal', refusal: '거절' }) });
    expect(refused).toEqual({ finishReason: 'SAFETY', index: 0 });
    const filtered = await call({ status: 'incomplete', incomplete_details: { reason: 'content_filter' }, output: [] });
    expect(filtered).toEqual({ finishReason: 'SAFETY', index: 0 });
  });

  it('오류 상태는 유지하고, 오류 글에 섞인 키는 가린다', async () => {
    network.mockResolvedValue(json({ error: { message: 'Incorrect API key provided: sk-proj-ab*cd.', code: 'invalid_api_key' } }, 401));
    const response = await create()(GEMINI('m', OPENAI_KEY), request());
    expect(response.status).toBe(401);
    const { error } = await response.json();
    expect(error).toMatchObject({ code: 401, status: 'invalid_api_key' });
    expect(error.message).not.toContain('sk-proj-ab');
    expect(network).toHaveBeenCalledTimes(1);
  });

  it('요청 취소 신호를 전달하고 네트워크 오류는 그대로 알린다', async () => {
    const { signal } = new AbortController();
    network.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(create()(GEMINI('m', OPENAI_KEY), { ...request(), signal })).rejects.toThrow('Failed to fetch');
    expect(sent().init.signal).toBe(signal);
  });
});

describe('키와 동의 확인', () => {
  const withAccess = (access) => createAiFetch({
    fetchImpl: network, getModels: async () => models, getAccess: async () => access,
  });

  it('화면 코드가 보낸 키와 관계없이 확인된 키와 그 서비스를 쓴다', async () => {
    network.mockResolvedValueOnce(openAiAnswer('답')).mockResolvedValueOnce(geminiAnswer());
    await withAccess({ status: 'ready', apiKey: 'sk-allowed' })(GEMINI('m', 'AIza-old'), request());
    expect(sent(0).url).toBe('https://api.openai.com/v1/responses');
    expect(sent(0).headers.get('authorization')).toBe('Bearer sk-allowed');
    await withAccess({ status: 'ready', apiKey: 'AIza-allowed' })(GEMINI('m', 'sk-old'), request());
    expect(sent(1).url).toContain('generativelanguage.googleapis.com');
    expect(sent(1).headers.get('x-goog-api-key')).toBe('AIza-allowed');
  });

  it.each([
    ['no-consent', '동의'], ['no-key', 'API 키'], ['no-user', '로그인'], ['error', '확인하지 못'],
  ])('%s 상태면 아무것도 보내지 않고 이유를 돌려준다', async (status, reason) => {
    const onBlocked = vi.fn();
    const aiFetch = createAiFetch({
      fetchImpl: network, getModels: async () => models, getAccess: async () => ({ status, apiKey: '' }), onBlocked,
    });
    const response = await aiFetch(GEMINI('m', 'AIza-old'), request());
    expect(network).not.toHaveBeenCalled();
    expect(response.status).toBe(403);
    const { error } = await response.json();
    expect(error).toMatchObject({ code: 403, status: 'AI_BLOCKED' });
    expect(error.message).toContain(reason);
    expect(onBlocked).toHaveBeenCalledWith(error.message);
  });

  it('AI와 관계없는 요청에서는 확인하지 않는다', async () => {
    network.mockResolvedValue(new Response('ok'));
    const getAccess = vi.fn();
    await createAiFetch({ fetchImpl: network, getModels: async () => models, getAccess })('https://example.com');
    expect(getAccess).not.toHaveBeenCalled();
  });
});

describe('다른 요청', () => {
  it('AI와 관계없는 요청은 그대로 보낸다', async () => {
    network.mockImplementation(async () => new Response('ok'));
    const init = { method: 'GET' };
    const aiFetch = create();
    await aiFetch('https://open.neis.go.kr/hub/meal', init);
    expect(network).toHaveBeenCalledWith('https://open.neis.go.kr/hub/meal', init);
    const url = new URL('https://example.com/?to=generativelanguage.googleapis.com/v1beta/models/m:generateContent');
    await aiFetch(url);
    expect(network).toHaveBeenLastCalledWith(url, undefined);
  });

  it('처리할 수 없는 Google AI 주소로도 OpenAI 키를 보내지 않는다', async () => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${OPENAI_KEY}`;
    await expect(create()(url)).rejects.toThrow('OpenAI');
    expect(network).not.toHaveBeenCalled();
  });

  it('Request 객체로 보낸 AI 요청도 처리한다', async () => {
    network.mockResolvedValue(openAiAnswer('답'));
    await create()(new Request(GEMINI('m', OPENAI_KEY), request()));
    expect(sent().url).toBe('https://api.openai.com/v1/responses');
    expect(sent().body.input[0].content[0].text).toBe('질문');
  });
});

describe('연결 확인', () => {
  it.each([
    ['sk-abc', 401, {}, '키'],
    ['sk-abc', 429, { code: 'insufficient_quota' }, '결제'],
    ['sk-abc', 404, {}, '모델'],
    ['AIza', 403, {}, '권한'],
    ['AIza', 503, {}, '잠시 후'],
  ])('%s 키의 오류(%i)를 알기 쉽게 알려 준다', async (key, status, error, message) => {
    network.mockResolvedValue(json({ error: { message: 'x', ...error } }, status));
    const result = await testAiConnection({ apiKey: key, models, fetchImpl: network });
    expect(result.ok).toBe(false);
    expect(result.message).toContain(message);
  });

  it('성공하면 어떤 서비스와 모델이 답했는지 알려 준다', async () => {
    network.mockImplementation(async (url) => (String(url).includes('openai') ? openAiAnswer('확인') : geminiAnswer()));
    expect(await testAiConnection({ apiKey: 'sk-abc', models, fetchImpl: network }))
      .toMatchObject({ ok: true, provider: 'openai', model: 'gpt-6.1-terra' });
    expect(await testAiConnection({ apiKey: 'AIza', models, fetchImpl: network }))
      .toMatchObject({ ok: true, provider: 'gemini', model: 'gemini-3.5-flash-lite' });
  });

  it('인터넷 오류와 빈 답도 실패로 알린다', async () => {
    network.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    expect((await testAiConnection({ apiKey: 'AIza', models, fetchImpl: network })).message).toContain('인터넷');
    network.mockResolvedValueOnce(json({ status: 'completed', output: [] }));
    expect((await testAiConnection({ apiKey: 'sk-abc', models, fetchImpl: network })).ok).toBe(false);
  });

  it('두 서비스의 이름과 키 발급 주소가 준비되어 있다', () => {
    expect(Object.keys(AI_PROVIDERS)).toEqual(['gemini', 'openai']);
    Object.values(AI_PROVIDERS).forEach(({ label, keyUrl, models: suggestions }) => {
      expect(label).toBeTruthy();
      expect(keyUrl).toMatch(/^https:\/\//);
      expect(suggestions.length).toBeGreaterThan(0);
    });
  });
});
