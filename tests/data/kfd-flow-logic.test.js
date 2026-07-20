import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// kfd-flow-logic.js는 callKfdGemini(window.AppState가 아니라 app-classic.js의 실제 export)를
// 직접 import한다 — 실제 app-classic.js를 로드하면(node 환경에는 window가 없어) 그 파일의
// top-level window.* 대입에서 즉시 터진다. legacy-globals.test.js와 동일한 패턴으로 모킹한다.
const mockAppState = vi.hoisted(() => ({ apiKey: '' }));

vi.mock('../../src/app/app-classic.js', () => ({
  AppState: mockAppState,
}));

import { generateKfdQuestions, buildAnswerList, runKfdAnalysis, callKfdGemini } from '../../src/ui/kfd-module/kfd-flow-logic.js';

describe('kfd-flow-logic', () => {
  it('AI 성공 시 고정3 + AI3 = 6문항을 반환한다', async () => {
    const callGemini = vi.fn().mockResolvedValue('{"questions":["질문A","질문B","질문C"]}');
    const qs = await generateKfdQuestions('data:image/png;base64,x', callGemini);
    expect(qs).toHaveLength(6);
    expect(qs[3].text).toBe('질문A');
    expect(qs[3].id).toBe('ai-1');
  });
  it('AI가 5개까지 주면 고정3 + AI5 = 8문항을 반환한다', async () => {
    const callGemini = vi.fn().mockResolvedValue('{"questions":["A","B","C","D","E","F"]}');
    const qs = await generateKfdQuestions('data:image/png;base64,x', callGemini);
    expect(qs).toHaveLength(8);
  });
  it('AI가 2개만 주면(3개 미만) 폴백으로 대체한다', async () => {
    const callGemini = vi.fn().mockResolvedValue('{"questions":["질문A","질문B"]}');
    const qs = await generateKfdQuestions('data:image/png;base64,x', callGemini);
    expect(qs).toHaveLength(7);
  });
  it('AI 실패/키 없음 시 폴백 질문으로 채운다', async () => {
    const qs = await generateKfdQuestions('data:...', vi.fn().mockResolvedValue(null));
    expect(qs.length).toBeGreaterThanOrEqual(6);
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
