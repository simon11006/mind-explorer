// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockAppState = vi.hoisted(() => ({ apiKey: 'AIzaSy-system-key-mock' }));

vi.mock('../../src/app/app-classic.js', () => ({
  AppState: mockAppState,
}));

import { getActiveApiKey, callGeminiAPI } from '../../src/app/legacy-globals.js';

const VALID_KEY = 'AIzaSy-validkey';
const FALLBACK_KEY = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';

// jsdom's localStorage is not functional in this environment — install a manual stub.
let _lsStore = {};
const fakeStorage = {
  getItem: (k) => Object.prototype.hasOwnProperty.call(_lsStore, k) ? _lsStore[k] : null,
  setItem: (k, v) => { _lsStore[k] = String(v); },
  removeItem: (k) => { delete _lsStore[k]; },
  clear: () => { _lsStore = {}; },
};

beforeEach(() => {
  _lsStore = {};
  vi.stubGlobal('localStorage', fakeStorage);
  delete window._forcedApiKey;
  delete window.getTeacherApiKey;
  mockAppState.apiKey = VALID_KEY;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function setUser(obj) {
  fakeStorage.setItem('currentUser', JSON.stringify(obj));
}

describe('getActiveApiKey', () => {
  it('returns _forcedApiKey when set on window', async () => {
    window._forcedApiKey = 'AIzaSy-forced-override';
    expect(await getActiveApiKey()).toBe('AIzaSy-forced-override');
  });

  it('admin: returns system apiKey when valid', async () => {
    setUser({ userType: 'admin' });
    expect(await getActiveApiKey()).toBe(VALID_KEY);
  });

  it('admin: returns fallback when system apiKey is empty', async () => {
    setUser({ userType: 'admin' });
    mockAppState.apiKey = '';
    expect(await getActiveApiKey()).toBe(FALLBACK_KEY);
  });

  it('admin: returns fallback when system apiKey contains whitespace', async () => {
    setUser({ userType: 'admin' });
    mockAppState.apiKey = 'bad key';
    expect(await getActiveApiKey()).toBe(FALLBACK_KEY);
  });

  it.each(['sk-proj-openai', 'AQ.new-gemini-key'])('OpenAI 키와 새 형식의 Gemini 키도 쓴다: %s', async (apiKey) => {
    setUser({ userType: 'teacher', apiKey, school: 'A초', grade: '5', class: '2' });
    expect(await getActiveApiKey()).toBe(apiKey);
  });

  it('teacher: returns own apiKey when valid', async () => {
    setUser({ userType: 'teacher', apiKey: 'AIzaSy-teacher-own-key', school: 'A초', grade: '5', class: '2' });
    expect(await getActiveApiKey()).toBe('AIzaSy-teacher-own-key');
  });

  it('teacher: falls back to system key when own apiKey missing', async () => {
    setUser({ userType: 'teacher', school: 'A초', grade: '5', class: '2' });
    expect(await getActiveApiKey()).toBe(VALID_KEY);
  });

  it('teacher: uses getTeacherApiKey result when provided and valid', async () => {
    setUser({ userType: 'teacher', school: 'A초', grade: '5', class: '2' });
    window.getTeacherApiKey = vi.fn().mockResolvedValue('AIzaSy-class-teacher-key');
    expect(await getActiveApiKey()).toBe('AIzaSy-class-teacher-key');
  });

  it('student: uses class teacher key via getTeacherApiKey when valid', async () => {
    setUser({ userType: 'student', school: 'A초', grade: '5', class: '2' });
    window.getTeacherApiKey = vi.fn().mockResolvedValue('AIzaSy-student-class-key');
    expect(await getActiveApiKey()).toBe('AIzaSy-student-class-key');
  });

  it('student: falls back to system key when no teacher key function', async () => {
    setUser({ userType: 'student', school: 'A초', grade: '5', class: '2' });
    expect(await getActiveApiKey()).toBe(VALID_KEY);
  });

  it('no user (empty localStorage): returns system key', async () => {
    expect(await getActiveApiKey()).toBe(VALID_KEY);
  });

  it('empty user object: returns system key', async () => {
    setUser({});
    expect(await getActiveApiKey()).toBe(VALID_KEY);
  });

  it('no user: returns fallback when system key also invalid', async () => {
    mockAppState.apiKey = '';
    expect(await getActiveApiKey()).toBe(FALLBACK_KEY);
  });
});

function makeOkResponse(text) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text }] } }],
    }),
  };
}

function makeErrorResponse(status) {
  return { ok: false, status, json: async () => ({}) };
}

describe('callGeminiAPI', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('returns text on success', async () => {
    fetch.mockResolvedValue(makeOkResponse('hello from Gemini'));
    const result = await callGeminiAPI('test prompt', { maxRetries: 1, _forceApiKey: VALID_KEY });
    expect(result).toBe('hello from Gemini');
  });

  it('includes prompt in fetch body', async () => {
    fetch.mockResolvedValue(makeOkResponse('ok'));
    await callGeminiAPI('my prompt', { maxRetries: 1, _forceApiKey: VALID_KEY });
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.contents[0].parts[0].text).toBe('my prompt');
  });

  it('passes an optional JSON response MIME type to Gemini', async () => {
    fetch.mockResolvedValue(makeOkResponse('{"ok":true}'));
    await callGeminiAPI('json prompt', {
      maxRetries: 1,
      _forceApiKey: VALID_KEY,
      responseMimeType: 'application/json',
    });

    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.generationConfig.responseMimeType).toBe('application/json');
  });

  it('passes an optional thinking budget to Gemini', async () => {
    fetch.mockResolvedValue(makeOkResponse('{"ok":true}'));
    await callGeminiAPI('structured prompt', {
      maxRetries: 1,
      _forceApiKey: VALID_KEY,
      thinkingBudget: 1024,
    });

    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.generationConfig.thinkingConfig).toEqual({ thinkingBudget: 1024 });
  });

  it('honors thinkingBudget: 0 (falsy but valid — turns thinking off)', async () => {
    fetch.mockResolvedValue(makeOkResponse('{"ok":true}'));
    await callGeminiAPI('structured prompt', {
      maxRetries: 1,
      _forceApiKey: VALID_KEY,
      thinkingBudget: 0,
      maxOutputTokens: 4000,
    });

    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.generationConfig.thinkingConfig).toEqual({ thinkingBudget: 0 });
    expect(body.generationConfig.maxOutputTokens).toBe(4000);
  });

  it('turns thinking off by default on flash models so answers are not cut mid-sentence', async () => {
    fetch.mockResolvedValue(makeOkResponse('ok'));
    await callGeminiAPI('p', { maxRetries: 1, _forceApiKey: VALID_KEY, maxOutputTokens: 300 });
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.generationConfig.thinkingConfig).toEqual({ thinkingBudget: 0 });
  });

  it('leaves thinking alone on models that cannot turn it off', async () => {
    fetch.mockResolvedValue(makeOkResponse('ok'));
    await callGeminiAPI('p', { maxRetries: 1, model: 'gemini-2.5-pro', _forceApiKey: VALID_KEY });
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.generationConfig.thinkingConfig).toBeUndefined();
  });

  it('uses specified model in request URL', async () => {
    fetch.mockResolvedValue(makeOkResponse('ok'));
    await callGeminiAPI('p', { maxRetries: 1, model: 'gemini-pro', _forceApiKey: VALID_KEY });
    expect(fetch.mock.calls[0][0]).toContain('gemini-pro');
  });

  it('retries on 503 and succeeds on second attempt', async () => {
    fetch
      .mockResolvedValueOnce(makeErrorResponse(503))
      .mockResolvedValue(makeOkResponse('retry succeeded'));
    const result = await callGeminiAPI('p', { maxRetries: 3, baseDelay: 0, _forceApiKey: VALID_KEY });
    expect(result).toBe('retry succeeded');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('throws after max retries on persistent 503', async () => {
    fetch.mockResolvedValue(makeErrorResponse(503));
    await expect(
      callGeminiAPI('p', { maxRetries: 2, baseDelay: 0, _forceApiKey: VALID_KEY })
    ).rejects.toThrow('서버가 일시적으로 사용 불가능합니다');
  });

  it('retries on network TypeError and succeeds', async () => {
    fetch
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValue(makeOkResponse('after network error'));
    const result = await callGeminiAPI('p', { maxRetries: 3, baseDelay: 0, _forceApiKey: VALID_KEY });
    expect(result).toBe('after network error');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('throws friendly network message after exhausting retries', async () => {
    fetch.mockRejectedValue(new TypeError('fetch failed'));
    await expect(
      callGeminiAPI('p', { maxRetries: 2, baseDelay: 0, _forceApiKey: VALID_KEY })
    ).rejects.toThrow('네트워크 연결을 확인해주세요');
  });

  it('throws immediately on 400 without retrying', async () => {
    fetch.mockResolvedValue(makeErrorResponse(400));
    await expect(
      callGeminiAPI('p', { maxRetries: 3, baseDelay: 0, _forceApiKey: VALID_KEY })
    ).rejects.toThrow('API 요청 형식이 잘못되었습니다');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('throws immediately on 403', async () => {
    fetch.mockResolvedValue(makeErrorResponse(403));
    await expect(
      callGeminiAPI('p', { maxRetries: 3, baseDelay: 0, _forceApiKey: VALID_KEY })
    ).rejects.toThrow('API 키 권한이 없습니다');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('retries when response has no candidates and succeeds', async () => {
    fetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ candidates: [] }) })
      .mockResolvedValue(makeOkResponse('got it on retry'));
    const result = await callGeminiAPI('p', { maxRetries: 3, baseDelay: 0, _forceApiKey: VALID_KEY });
    expect(result).toBe('got it on retry');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('throws after max retries with no candidates', async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => ({ candidates: [] }) });
    await expect(
      callGeminiAPI('p', { maxRetries: 2, baseDelay: 0, _forceApiKey: VALID_KEY })
    ).rejects.toThrow('API 응답 형식이 올바르지 않습니다');
  });

  it('teacher 429: tries admin fallback key', async () => {
    setUser({ userType: 'teacher', school: 'A초', grade: '5', class: '2' });
    fetch
      .mockResolvedValueOnce(makeErrorResponse(429))   // teacher key → 429
      .mockResolvedValue(makeOkResponse('admin fallback'));   // admin fallback → ok
    const result = await callGeminiAPI('p', { maxRetries: 3, baseDelay: 0, _forceApiKey: VALID_KEY });
    expect(result).toBe('admin fallback');
  });
});
