import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createDemoAiFetch, DEMO_AI_ENDPOINT, fetchDemoAiStatus } from '../../src/app/demo/demo-live-ai.js';
import { createDemoAiHandler, loadDemoAiSettings } from '../../server/demo-ai-handler.js';
import { createAiConsent } from '../../src/data/ai-consent.js';

const models = { gemini: 'gemini-3.1-flash-lite', openai: 'gpt-6-luna' };
const payload = { contents: [{ parts: [{ text: '가상 학생의 입력' }, { inlineData: { mimeType: 'image/png', data: 'fake-image' } }] }], generationConfig: { maxOutputTokens: 4000 } };
const request = (body = payload, extra = {}) => new Request('https://school.example/.netlify/functions/demo-ai', {
  method: 'POST', body: JSON.stringify(body), ...extra,
});

describe('체험의 실제 AI 연결', () => {
  it('학생·교사의 기존 요청을 키 없이 서버에 보내고 실제 응답을 그대로 돌려준다', async () => {
    const actual = Response.json({ candidates: [{ content: { parts: [{ text: '실제 AI 응답' }] } }] });
    const network = vi.fn(async () => actual);
    const fetchDemo = createDemoAiFetch({ fetchImpl: network });
    const result = await fetchDemo('https://generativelanguage.googleapis.com/v1beta/models/old:generateContent?key=must-not-leak', { method: 'POST', body: JSON.stringify(payload), headers: { 'x-goog-api-key': 'must-not-leak' } });
    expect(result).toBe(actual);
    expect(network.mock.calls[0][0]).toBe(DEMO_AI_ENDPOINT);
    expect(network.mock.calls[0][1].body).toBe(JSON.stringify(payload));
    expect(JSON.stringify(network.mock.calls)).not.toContain('must-not-leak');
  });

  it('Request 객체의 본문과 취소 신호를 보존하며 일반 요청은 그대로 보낸다', async () => {
    const network = vi.fn(async () => Response.json({}));
    const fetchDemo = createDemoAiFetch({ fetchImpl: network });
    const original = new Request('https://generativelanguage.googleapis.com/v1beta/models/test:generateContent', { method: 'POST', body: JSON.stringify(payload) });
    await fetchDemo(original);
    expect(network.mock.calls[0][1].body).toBe(JSON.stringify(payload));
    expect(network.mock.calls[0][1].signal).toBe(original.signal);
    await fetchDemo('/assets/example.png');
    expect(network.mock.calls[1][0]).toBe('/assets/example.png');
  });

  it('실패를 가짜 AI의 성공 응답으로 바꾸지 않는다', async () => {
    const fetchDemo = createDemoAiFetch({ fetchImpl: async () => Response.json({ error: { message: '실패' } }, { status: 503 }) });
    const response = await fetchDemo('https://generativelanguage.googleapis.com/v1beta/models/test:generateContent', { body: '{}' });
    expect(response.status).toBe(503);
    expect((await response.json()).candidates).toBeUndefined();
    await expect(fetchDemoAiStatus(async () => Response.json({}, { status: 503 }))).rejects.toThrow();
  });

  it('실제 체험 런타임에는 가짜 AI를 설치하지 않는다', () => {
    const runtime = readFileSync('src/app/demo/demo-runtime.js', 'utf8');
    expect(runtime).not.toContain('installDemoAiFetch');
    const setup = readFileSync('src/app/ai-gateway-setup.js', 'utf8');
    expect(setup).toContain('isDemoFirestore ? createDemoAiFetch');
  });
});

describe('관리자 API를 사용하는 체험 서버', () => {
  it('운영 학생·교사 자료 없이 관리자 키와 모델 두 문서만 읽는다', async () => {
    const field = (value) => value === null ? { nullValue: null } : Array.isArray(value) ? { arrayValue: { values: value.map(field) } } : typeof value === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, field(v)])) } } : { stringValue: value };
    const fetchImpl = vi.fn(async (url) => Response.json({ fields: field(url.endsWith('aiSharedKey') ? { apiKey: 'configured-key', consent: createAiConsent() } : models).mapValue.fields }));
    const settings = await loadDemoAiSettings(fetchImpl);
    expect(settings).toMatchObject({ status: 'ready', apiKey: 'configured-key', models });
    expect(fetchImpl.mock.calls.map(([url]) => url.split('/').pop()).sort()).toEqual(['aiModels', 'aiSharedKey']);
    expect(fetchImpl.mock.calls.every(([, init]) => !init?.method || init.method === 'GET')).toBe(true);
  });

  it.each(['gemini', 'openai'])('%s 관리자 키로 입력과 그림을 실제 AI에 전달한다', async (provider) => {
    const apiKey = provider === 'openai' ? 'sk-secret-test' : 'gemini-secret-test';
    const fetchImpl = vi.fn(async () => Response.json(provider === 'openai'
      ? { output: [{ type: 'message', content: [{ type: 'output_text', text: '관리자 모델의 분석' }] }] }
      : { candidates: [{ content: { parts: [{ text: '관리자 모델의 분석' }] } }] }));
    const handle = createDemoAiHandler({ fetchImpl, loadSettings: async () => ({ status: 'ready', apiKey, models }) });
    const response = await handle(request());
    const data = await response.json();
    expect(data.candidates[0].content.parts[0].text).toBe('관리자 모델의 분석');
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toContain(provider === 'openai' ? 'api.openai.com' : models.gemini);
    expect(init.body).toContain('가상 학생의 입력');
    expect(init.body).toContain('fake-image');
    expect(JSON.stringify(data)).not.toContain(apiKey);
  });

  it.each(['no-key', 'no-consent'])('%s이면 AI 요청 없이 실패를 알린다', async (status) => {
    const fetchImpl = vi.fn();
    const handle = createDemoAiHandler({ fetchImpl, loadSettings: async () => ({ status, apiKey: '', models }) });
    expect((await handle(request())).status).toBe(503);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('연결 표시에는 실제 키를 보내지 않는다', async () => {
    const handle = createDemoAiHandler({ loadSettings: async () => ({ status: 'ready', apiKey: 'sk-secret-test', models }) });
    const response = await handle(new Request('https://school.example/.netlify/functions/demo-ai'));
    expect(await response.json()).toEqual({ status: 'ready', provider: 'openai', model: models.openai });
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('다른 사이트·잘못된 본문은 실제 AI에 보내지 않는다', async () => {
    const fetchImpl = vi.fn();
    const handle = createDemoAiHandler({ fetchImpl, loadSettings: async () => ({ status: 'ready', apiKey: 'key', models }) });
    expect((await handle(request(payload, { headers: { origin: 'https://other.example' } }))).status).toBe(403);
    expect((await handle(request({}))).status).toBe(400);
    expect((await handle(request(payload, { body: 'invalid' }))).status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('AI의 오류 응답에 들어 있는 키는 화면으로 돌려주지 않는다', async () => {
    const handle = createDemoAiHandler({ fetchImpl: async () => Response.json({ error: { message: 'invalid secret-test-key' } }, { status: 403 }), loadSettings: async () => ({ status: 'ready', apiKey: 'secret-test-key', models }) });
    const response = await handle(request());
    expect(response.status).toBe(403);
    expect(await response.text()).not.toContain('secret-test-key');
  });
});
