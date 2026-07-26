import { describe, expect, it } from 'vitest';
import { buildPitrFallbackAnalysis, buildPitrAnswerList, PITR_FIXED_QUESTIONS, PITR_FALLBACK_AI_QUESTIONS } from '../../src/data/pitr-analysis.js';

describe('pitr-analysis', () => {
  it('고정 문항은 문헌 표준 PDI 기반 5개이고 id가 유일하다', () => {
    expect(PITR_FIXED_QUESTIONS).toHaveLength(5);
    expect(new Set(PITR_FIXED_QUESTIONS.map((q) => q.id)).size).toBe(5);
    // PITR의 핵심 구인(스트레스=비, 대처자원=필요한 것)이 고정 문항에 반드시 있어야 한다.
    const ids = PITR_FIXED_QUESTIONS.map((q) => q.id);
    expect(ids).toContain('rain');
    expect(ids).toContain('need');
  });

  it('폴백 AI 문항은 정확히 5개를 채울 수 있게 5개 이상이다', () => {
    expect(PITR_FALLBACK_AI_QUESTIONS.length).toBeGreaterThanOrEqual(5);
  });

  // AI 생성이 실패하면 폴백이 그대로 학생에게 노출된다 — 고정 5문항과 주제가 겹치면
  // 학생이 같은 질문을 두 번 받는다. 문항 문구를 고칠 때 이 불변식이 깨지지 않게 지킨다.
  it('폴백 AI 문항은 고정 문항과 주제가 겹치지 않는다', () => {
    const fallbackText = PITR_FALLBACK_AI_QUESTIONS.join(' ');
    expect(PITR_FALLBACK_AI_QUESTIONS).not.toContain(
      PITR_FIXED_QUESTIONS.map((q) => q.text).find((text) => PITR_FALLBACK_AI_QUESTIONS.includes(text))
    );
    // 고정 문항이 이미 물은 주제어가 폴백에 다시 등장하지 않아야 한다.
    ['얼마나 내리고', '어떤 기분', '가장 필요한 것', '무엇을 하고 있나요'].forEach((covered) => {
      expect(fallbackText).not.toContain(covered);
    });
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
