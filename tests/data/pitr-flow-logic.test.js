import { describe, it, expect, vi } from 'vitest';

// pitr-flow-logic.js는 AppState를 app-classic.js에서 직접 import한다 — 실제 app-classic.js를
// 로드하면(node 환경에는 window가 없어) 그 파일의 top-level window.* 대입에서 즉시 터진다.
// kfd-flow-logic.test.js와 동일한 패턴으로 모킹한다.
const mockAppState = vi.hoisted(() => ({ apiKey: '' }));

vi.mock('../../src/app/app-classic.js', () => ({
  AppState: mockAppState,
}));

import { generatePitrAiQuestions } from '../../src/ui/pitr-module/pitr-flow-logic.js';

describe('generatePitrAiQuestions', () => {
  const fixedQa = [{ question: '그림 속 사람은 누구인가요?', answer: '나예요' }];

  it('AI가 5개를 주면 그대로 5문항을 반환한다', async () => {
    const callGemini = vi.fn().mockResolvedValue('{"questions":["A","B","C","D","E"]}');
    const qs = await generatePitrAiQuestions('data:image/png;base64,x', fixedQa, callGemini);
    expect(qs).toHaveLength(5);
    expect(qs[0]).toEqual({ id: 'ai-1', text: 'A' });
  });

  it('AI가 4개만 주면(5개 미만) 폴백 질문으로 채운다', async () => {
    const callGemini = vi.fn().mockResolvedValue('{"questions":["A","B","C","D"]}');
    const qs = await generatePitrAiQuestions('data:image/png;base64,x', fixedQa, callGemini);
    expect(qs).toHaveLength(5);
    expect(qs[0].text).not.toBe('A');
  });

  it('AI 실패/키 없음 시 폴백 질문 5개로 채운다', async () => {
    const qs = await generatePitrAiQuestions('data:...', fixedQa, vi.fn().mockResolvedValue(null));
    expect(qs).toHaveLength(5);
  });
});
