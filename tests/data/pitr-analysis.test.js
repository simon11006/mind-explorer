import { describe, expect, it } from 'vitest';
import { buildPitrFallbackAnalysis, buildPitrAnswerList, PITR_FIXED_QUESTIONS, PITR_FALLBACK_AI_QUESTIONS } from '../../src/data/pitr-analysis.js';

describe('pitr-analysis', () => {
  it('고정 문항은 3개, 폴백 AI 문항은 3~5개 범위를 채울 수 있게 4개 이상이다', () => {
    expect(PITR_FIXED_QUESTIONS).toHaveLength(3);
    expect(PITR_FALLBACK_AI_QUESTIONS.length).toBeGreaterThanOrEqual(4);
  });

  it('buildPitrAnswerList는 질문·답변을 짝지어 빈 답변을 거른다', () => {
    const out = buildPitrAnswerList(
      [{ id: 'a', text: 'Qa' }, { id: 'b', text: 'Qb' }],
      { a: ' 답 ', b: '' }
    );
    expect(out).toEqual([{ id: 'a', question: 'Qa', answer: '답' }]);
  });

  it('builds student and teacher fallback reports', () => {
    const qa = [
      { id: 'person', question: '그림 속 사람은 누구인가요?', answer: '나 같아요' },
      { id: 'ai-1', question: '비는 얼마나 세게 내리고 있나요?', answer: '비가 많이 와요' },
      { id: 'feeling', question: '그림 속 사람은 지금 어떤 기분인가요?', answer: '조금 무서워요' },
      { id: 'ai-2', question: '비를 막아주는 것이 있나요?', answer: '우산이 있어요' },
      { id: 'need', question: '이 사람에게 지금 가장 필요한 것은 무엇인가요?', answer: '선생님 도움이 필요해요' },
    ];
    const analysis = buildPitrFallbackAnalysis({ studentName: '민수', qa });

    expect(analysis.studentReport.weatherSummary).toContain('세찬 비');
    expect(analysis.studentReport.encouragement).toContain('민수');
    expect(analysis.teacherReport.summary).toContain('진단이 아니라');
    expect(analysis.observations.protection.hasRecognizedResource).toBe(true);
  });

  it('uses attention level when rain is strong and protection is absent', () => {
    const analysis = buildPitrFallbackAnalysis({
      qa: [
        { id: 'ai-1', question: '비는 얼마나 세게 내리고 있나요?', answer: '폭우가 엄청 세게 와요' },
        { id: 'ai-2', question: '비를 막아주는 것이 있나요?', answer: '아무것도 없어요' },
      ],
    });
    expect(analysis.riskSignals.level).toBe('attention');
  });
});
