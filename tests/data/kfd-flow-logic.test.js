import { describe, it, expect, vi } from 'vitest';
import { generateKfdQuestions, buildAnswerList, runKfdAnalysis } from '../../src/ui/kfd-module/kfd-flow-logic.js';

describe('kfd-flow-logic', () => {
  it('AI 성공 시 고정4 + AI2 = 6문항을 반환한다', async () => {
    const callGemini = vi.fn().mockResolvedValue('{"questions":["질문A","질문B"]}');
    const qs = await generateKfdQuestions('data:image/png;base64,x', callGemini);
    expect(qs).toHaveLength(6);
    expect(qs[4].text).toBe('질문A');
    expect(qs[4].id).toBe('ai-1');
  });
  it('AI 실패/키 없음 시 폴백 질문으로 6문항을 채운다', async () => {
    const qs = await generateKfdQuestions('data:...', vi.fn().mockResolvedValue(null));
    expect(qs).toHaveLength(6);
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
