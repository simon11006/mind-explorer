import { describe, it, expect } from 'vitest';
import { demoAiText } from '../../src/app/demo/demo-ai.js';
import { buildPitrQuestionPrompt, buildPitrStudentAnalysisPrompt, buildPitrTeacherAnalysisPrompt } from '../../src/data/pitr-prompts.js';
import { buildKfdQuestionPrompt, buildKfdStudentAnalysisPrompt, buildKfdTeacherAnalysisPrompt } from '../../src/data/kfd-prompts.js';
import { normalizePitrStudentAnalysis, parsePitrJson } from '../../src/data/pitr-result-helpers.js';

/*
 * 체험에서 그림 검사를 하면 추가 질문·결과지·교사 보고서가 "(예시) 친구들과 함께하는…"
 * 같은 엉뚱한 문장으로 채워졌다. 실제 프롬프트를 넣었을 때 칸의 뜻에 맞는 응답이 나오는지 고정한다.
 */
const qa = [
  { question: '그림 속 사람은 누구인가요?', answer: '우산을 쓴 나예요.' },
  { question: '무엇을 하고 있나요?', answer: '집에 가고 있어요.' },
  { question: '기분은?', answer: '조금 춥지만 괜찮아요.' },
  { question: '비는?', answer: '비가 조금 세게 와요.' },
  { question: '필요한 것은?', answer: '따뜻한 코코아요.' },
];

describe('체험 그림 검사 AI 응답', () => {
  it('추가 질문은 진짜 질문 5개다(예시 문장이 질문으로 나오면 안 된다)', () => {
    for (const prompt of [buildPitrQuestionPrompt(qa), buildKfdQuestionPrompt(qa)]) {
      const { questions } = JSON.parse(demoAiText(prompt));
      expect(questions).toHaveLength(5);
      questions.forEach((q) => {
        expect(q).toMatch(/\?$/);
        expect(q).not.toContain('(예시)');
      });
    }
  });

  it('비 내리는 날 학생 결과지: 학생 답변을 인용하고 앱의 파서를 그대로 통과한다', () => {
    const report = normalizePitrStudentAnalysis(parsePitrJson(demoAiText(buildPitrStudentAnalysisPrompt(qa))));
    expect(report.weatherSummary).toContain('집에 가고 있어요.');
    expect(report.nextSteps).toHaveLength(3);
    expect(JSON.stringify(report)).not.toContain('(예시)');
  });

  it('교사용 보고서: 위험도는 정해진 값 중 하나, 안전 안내는 비어 있다', () => {
    const pitr = JSON.parse(demoAiText(buildPitrTeacherAnalysisPrompt({ grade: '4', qa })));
    expect(Object.keys(pitr.areas)).toEqual(['stress', 'resources', 'selfImage', 'additionalStressors', 'pdi']);
    expect(pitr.riskLevel).toBe('good');
    expect(pitr.safetyNote).toBe('');

    const kfd = JSON.parse(demoAiText(buildKfdTeacherAnalysisPrompt({ grade: '4', qa })));
    expect(Object.keys(kfd.areas)).toEqual(['actions', 'styles', 'symbols', 'dynamics', 'figures']);
    expect(kfd.riskLevel).toBe('good');
  });

  it('가족 그림 학생 결과지도 칸의 뜻에 맞게 채운다', () => {
    const kfd = JSON.parse(demoAiText(buildKfdStudentAnalysisPrompt(qa)));
    expect(kfd.familyStrengths).toHaveLength(2);
    expect(kfd.greeting).not.toContain('(예시)');
  });
});
