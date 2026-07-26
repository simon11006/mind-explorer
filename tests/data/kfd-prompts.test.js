import { describe, it, expect } from 'vitest';
import {
  KFD_FIXED_QUESTIONS, KFD_FALLBACK_AI_QUESTIONS,
  buildKfdQuestionPrompt, buildKfdStudentAnalysisPrompt, buildKfdTeacherAnalysisPrompt,
} from '../../src/data/kfd-prompts.js';

describe('kfd-prompts', () => {
  it('고정 PDI 질문은 문헌 표준 기반 5개이고 id가 유일하다', () => {
    expect(KFD_FIXED_QUESTIONS).toHaveLength(5);
    expect(new Set(KFD_FIXED_QUESTIONS.map(q => q.id)).size).toBe(5);
    // Burns & Kaufman 표준 절차의 핵심 항목(그린 순서·행위·생략)이 빠지지 않아야 한다.
    const ids = KFD_FIXED_QUESTIONS.map((q) => q.id);
    expect(ids).toContain('order');
    expect(ids).toContain('doing');
    expect(ids).toContain('omitted');
  });
  it('폴백 AI 질문은 정확히 5개를 채울 수 있게 5개 이상이다', () => {
    expect(KFD_FALLBACK_AI_QUESTIONS.length).toBeGreaterThanOrEqual(5);
  });
  // AI 생성이 실패하면 폴백이 그대로 학생에게 노출된다 — 고정 5문항과 주제가 겹치면
  // 학생이 같은 질문을 두 번 받는다.
  it('폴백 AI 질문은 고정 질문과 주제가 겹치지 않는다', () => {
    const fallbackText = KFD_FALLBACK_AI_QUESTIONS.join(' ');
    KFD_FIXED_QUESTIONS.forEach((fixed) => {
      expect(KFD_FALLBACK_AI_QUESTIONS).not.toContain(fixed.text);
    });
    ['각각 누구야', '무엇을 하고 있어', '가장 먼저 그렸어', '어떤 기분', '빠뜨린 가족'].forEach((covered) => {
      expect(fallbackText).not.toContain(covered);
    });
  });
  it('질문 생성 프롬프트에 흑백·색 금지·기존 답변·JSON 규칙이 들어있다', () => {
    const p = buildKfdQuestionPrompt([{ question: '누구야?', answer: '엄마랑 나' }]);
    expect(p).toContain('흑백');
    expect(p).toContain('색에 대한 질문 금지');
    expect(p).toContain('정확히');
    expect(p).toContain('엄마랑 나');
    expect(p).toContain('"questions"');
    // 사용자 요구: 기본 5문항과 겹치는 질문 금지 + 학생이 답할 수 있는 구체적 질문
    expect(p).toContain('중복 절대 금지');
    expect(p).toContain('표현만 바꿔서 같은 주제를 다시 묻는 것도 중복');
    expect(p).toContain('기본 질문 5개');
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
