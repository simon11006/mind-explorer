import { describe, expect, it, vi } from 'vitest';
import { generatePitrTeacherAnalysis } from '../../src/ui/teacher-pitr/pitr-teacher-analysis.js';

describe('pitr-teacher-analysis', () => {
  const test = {
    id: 'p1',
    student: { grade: 4 },
    drawing: { pitr: 'data:image/png;base64,x' },
    responses: { q2: { question: '비', answer: '많이 와요' } },
  };

  it('returns cached teacher analysis without calling AI', async () => {
    const cached = { summary: 'cached', areas: {}, riskLevel: 'normal' };
    const callGemini = vi.fn();
    const result = await generatePitrTeacherAnalysis({ ...test, teacherAnalysis: cached }, callGemini);
    expect(result).toBe(cached);
    expect(callGemini).not.toHaveBeenCalled();
  });

  it('generates and saves normalized teacher analysis', async () => {
    const callGemini = vi.fn().mockResolvedValue(JSON.stringify({
      summary: '요약',
      areas: { stress: { observed: '비', interpretation: '가설', note: '참고' } },
      riskLevel: 'attention',
    }));
    const updateTestResultFn = vi.fn();
    const result = await generatePitrTeacherAnalysis(test, callGemini, { updateTestResultFn });
    expect(result.summary).toBe('요약');
    expect(result.riskLevel).toBe('attention');
    expect(updateTestResultFn).toHaveBeenCalledWith('pitr', 'p1', expect.objectContaining({ teacherAnalysis: result }), expect.any(Object));
  });
});
