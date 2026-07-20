import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// kfd-flow-logic.js는 callKfdGemini(window.AppState가 아니라 app-classic.js의 실제 export)를
// 직접 import한다 — 실제 app-classic.js를 로드하면(node 환경에는 window가 없어) 그 파일의
// top-level window.* 대입에서 즉시 터진다. legacy-globals.test.js와 동일한 패턴으로 모킹한다.
const mockAppState = vi.hoisted(() => ({ apiKey: '' }));

vi.mock('../../src/app/app-classic.js', () => ({
  AppState: mockAppState,
}));

import { generateKfdAiQuestions, buildAnswerList, runKfdAnalysis, callKfdGemini } from '../../src/ui/kfd-module/kfd-flow-logic.js';

const FIXED_QA = [{ question: '그림 속 사람들은 각각 누구야?', answer: '엄마랑 나' }];

describe('kfd-flow-logic', () => {
  it('AI가 정확히 5개를 주면 그대로 5문항을 반환한다', async () => {
    const callGemini = vi.fn().mockResolvedValue('{"questions":["A","B","C","D","E"]}');
    const qs = await generateKfdAiQuestions('data:image/png;base64,x', FIXED_QA, callGemini);
    expect(qs).toHaveLength(5);
    expect(qs[0]).toEqual({ id: 'ai-1', text: 'A' });
  });
  it('AI가 4개만 주면(5개 미만) 폴백으로 대체한다', async () => {
    const callGemini = vi.fn().mockResolvedValue('{"questions":["A","B","C","D"]}');
    const qs = await generateKfdAiQuestions('data:image/png;base64,x', FIXED_QA, callGemini);
    expect(qs).toHaveLength(5);
    expect(qs[0].text).not.toBe('A');
  });
  it('AI 실패/키 없음 시 폴백 질문 5개로 채운다', async () => {
    const qs = await generateKfdAiQuestions('data:...', FIXED_QA, vi.fn().mockResolvedValue(null));
    expect(qs).toHaveLength(5);
  });
  it('buildAnswerList는 질문·답변을 짝지어 빈 답변을 거른다', () => {
    const out = buildAnswerList(
      [{ id: 'a', text: 'Qa' }, { id: 'b', text: 'Qb' }],
      { a: ' 답 ', b: '' }
    );
    expect(out).toEqual([{ id: 'a', question: 'Qa', answer: '답' }]);
  });
  it('runKfdAnalysis는 파싱 실패 시 null을 반환한다(호출측 기본 결과 사용)', async () => {
    const result = await runKfdAnalysis({ drawing: 'd', qa: [] }, vi.fn().mockResolvedValue('망가진 응답'));
    expect(result).toBeNull();
  });
});

describe('callKfdGemini', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    mockAppState.apiKey = '';
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('AppState.apiKey가 없으면 fetch를 호출하지 않고 null을 반환한다', async () => {
    global.fetch = vi.fn();
    const result = await callKfdGemini('prompt', 'data:image/png;base64,x');
    expect(result).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('AppState.apiKey(import된 실제 싱글턴)가 있으면 그 키로 fetch를 호출한다', async () => {
    mockAppState.apiKey = 'AIzaSy-test-key';
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '응답' }] } }] }),
    });
    const result = await callKfdGemini('prompt', 'data:image/png;base64,x');
    expect(result).toBe('응답');
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch.mock.calls[0][0]).toContain('key=AIzaSy-test-key');
  });
});
