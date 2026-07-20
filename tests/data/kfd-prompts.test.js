import { describe, it, expect } from 'vitest';
import {
  KFD_FIXED_QUESTIONS, KFD_FALLBACK_AI_QUESTIONS,
  buildKfdQuestionPrompt, buildKfdStudentAnalysisPrompt, buildKfdTeacherAnalysisPrompt,
} from '../../src/data/kfd-prompts.js';

describe('kfd-prompts', () => {
  it('고정 PDI 질문은 3개이고 id가 유일하다', () => {
    expect(KFD_FIXED_QUESTIONS).toHaveLength(3);
    expect(new Set(KFD_FIXED_QUESTIONS.map(q => q.id)).size).toBe(3);
  });
  it('폴백 AI 질문은 정확히 5개를 채울 수 있게 5개 이상이다', () => {
    expect(KFD_FALLBACK_AI_QUESTIONS.length).toBeGreaterThanOrEqual(5);
  });
  it('질문 생성 프롬프트에 흑백·색 금지·기존 답변·JSON 규칙이 들어있다', () => {
    const p = buildKfdQuestionPrompt([{ question: '누구야?', answer: '엄마랑 나' }]);
    expect(p).toContain('흑백');
    expect(p).toContain('색에 대한 질문 금지');
    expect(p).toContain('정확히');
    expect(p).toContain('엄마랑 나');
    expect(p).toContain('"questions"');
  });
  it('학생 분석 프롬프트에 Q&A가 삽입되고 진단 금지 규칙이 있다', () => {
    const qa = [{ question: '누구야?', answer: '엄마랑 나' }];
    const p = buildKfdStudentAnalysisPrompt(qa);
    expect(p).toContain('Q: 누구야?');
    expect(p).toContain('A: 엄마랑 나');
    expect(p).toContain('진단');
    expect(p).toContain('"familyStrengths"');
  });
  it('교사 분석 프롬프트에 5영역·가설 언어·riskLevel·safetyNote가 있다', () => {
    const p = buildKfdTeacherAnalysisPrompt({ grade: 4, qa: [{ question: 'q', answer: 'a' }] });
    expect(p).toContain('인물상의 행위');
    expect(p).toContain('색채 해석은 하지 마세요');
    expect(p).toContain('"riskLevel"');
    expect(p).toContain('"safetyNote"');
    expect(p).toContain('4학년');
  });
});
