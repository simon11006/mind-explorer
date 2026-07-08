import { describe, expect, it } from 'vitest';
import { buildPitrStudentAnalysisPrompt, buildPitrTeacherAnalysisPrompt } from '../../src/data/pitr-prompts.js';

describe('pitr-prompts', () => {
  it('student prompt forbids diagnostic wording and requests studentReport JSON', () => {
    const prompt = buildPitrStudentAnalysisPrompt({ q2: { answer: '비가 많이 와요' } });
    expect(prompt).toContain('진단 도구가 아니라');
    expect(prompt).toContain('불안, 위축, 회피');
    expect(prompt).toContain('"studentReport"');
    expect(prompt).toContain('비가 많이 와요');
  });

  it('teacher prompt separates observed facts and interpretations', () => {
    const prompt = buildPitrTeacherAnalysisPrompt({ grade: 4, responses: { q4: { answer: '우산이 있어요' } } });
    expect(prompt).toContain('관찰된 사실');
    expect(prompt).toContain('가능한 해석');
    expect(prompt).toContain('"stress"');
    expect(prompt).toContain('우산이 있어요');
  });
});
