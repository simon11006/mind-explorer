import { describe, expect, it } from 'vitest';
import { buildPitrFallbackAnalysis, normalizePitrResponses, PITR_QUESTIONS } from '../../src/data/pitr-analysis.js';

describe('pitr-analysis', () => {
  it('normalizes fixed PDI responses with question text', () => {
    const responses = normalizePitrResponses({ q2: '비가 세게 와요' });
    expect(Object.keys(responses)).toHaveLength(PITR_QUESTIONS.length);
    expect(responses.q2).toMatchObject({
      question: '비는 얼마나 세게 내리고 있나요?',
      answer: '비가 세게 와요',
    });
  });

  it('builds student and teacher fallback reports', () => {
    const analysis = buildPitrFallbackAnalysis({
      studentName: '민수',
      responses: {
        q1: { answer: '나 같아요' },
        q2: { answer: '비가 많이 와요' },
        q3: { answer: '조금 무서워요' },
        q4: { answer: '우산이 있어요' },
        q5: { answer: '선생님 도움이 필요해요' },
        q6: { answer: '친구랑 놀고 싶어요' },
      },
    });

    expect(analysis.studentReport.weatherSummary).toContain('세찬 비');
    expect(analysis.studentReport.encouragement).toContain('민수');
    expect(analysis.teacherReport.summary).toContain('진단이 아니라');
    expect(analysis.observations.protection.hasRecognizedResource).toBe(true);
  });

  it('uses attention level when rain is strong and protection is absent', () => {
    const analysis = buildPitrFallbackAnalysis({
      responses: {
        q2: { answer: '폭우가 엄청 세게 와요' },
        q4: { answer: '아무것도 없어요' },
      },
    });
    expect(analysis.riskSignals.level).toBe('attention');
  });
});
