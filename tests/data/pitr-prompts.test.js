import { describe, expect, it } from 'vitest';
import { buildPitrQuestionPrompt, buildPitrStudentAnalysisPrompt, buildPitrTeacherAnalysisPrompt } from '../../src/data/pitr-prompts.js';

describe('pitr-prompts', () => {
  it('question prompt asks for exactly 5 grounded questions, includes prior answers, and forbids ambiguous mark references', () => {
    const prompt = buildPitrQuestionPrompt([{ question: '그림 속 사람은 누구인가요?', answer: '나예요' }]);
    expect(prompt).toContain('정확히 5개');
    expect(prompt).toContain('나예요');
    expect(prompt).toContain('무엇을 가리키는지');
    expect(prompt).toContain('"questions"');
  });

  it('student prompt forbids diagnostic wording and requests studentReport JSON', () => {
    const prompt = buildPitrStudentAnalysisPrompt([{ question: '비는 얼마나 세게 오나요?', answer: '비가 많이 와요' }]);
    expect(prompt).toContain('진단 도구가 아니라');
    expect(prompt).toContain('불안, 위축, 회피');
    expect(prompt).toContain('"studentReport"');
    expect(prompt).toContain('비가 많이 와요');
  });

  it('teacher prompt separates observed facts and interpretations', () => {
    const prompt = buildPitrTeacherAnalysisPrompt({ grade: 4, qa: [{ question: '비를 막아주는 것이 있나요?', answer: '우산이 있어요' }] });
    expect(prompt).toContain('관찰된 사실');
    expect(prompt).toContain('가능한 해석');
    expect(prompt).toContain('"stress"');
    expect(prompt).toContain('우산이 있어요');
  });
});
