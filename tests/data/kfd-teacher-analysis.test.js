import { describe, it, expect, vi } from 'vitest';
import { generateKfdTeacherAnalysis } from '../../src/ui/teacher-kfd/kfd-teacher-analysis.js';

describe('generateKfdTeacherAnalysis', () => {
  it('이미 teacherAnalysis가 있으면 AI를 다시 호출하지 않고 그대로 반환한다', async () => {
    const cached = { summary: '기존 분석' };
    const test = { id: 't1', teacherAnalysis: cached, studentInfo: { grade: 4 }, answers: [] };
    const callGemini = vi.fn();
    const updateTestResultFn = vi.fn();
    const result = await generateKfdTeacherAnalysis(test, callGemini, { updateTestResultFn });
    expect(result).toBe(cached);
    expect(callGemini).not.toHaveBeenCalled();
    expect(updateTestResultFn).not.toHaveBeenCalled();
  });

  it('teacherAnalysis가 없으면 AI를 호출하고 결과를 저장한다', async () => {
    const test = {
      id: 't1',
      teacherAnalysis: null,
      studentInfo: { grade: 4 },
      answers: [{ question: 'q', answer: 'a' }],
      drawing: 'd',
    };
    const callGemini = vi.fn().mockResolvedValue(
      '{"summary":"새 분석","areas":{},"strengths":[],"attentionPoints":[],"homeConnection":[],"riskLevel":"normal","safetyNote":""}'
    );
    const updateTestResultFn = vi.fn().mockResolvedValue();
    const result = await generateKfdTeacherAnalysis(test, callGemini, { updateTestResultFn });

    expect(result.summary).toBe('새 분석');
    expect(callGemini).toHaveBeenCalledTimes(1);
    // 프롬프트에 학년과 질문/답변이 반영됐는지 확인
    const [promptArg, imageArg] = callGemini.mock.calls[0];
    expect(promptArg).toContain('4학년');
    expect(promptArg).toContain('Q: q');
    expect(imageArg).toBe('d');

    // 캐시를 위해 updateTestResult(-like)이 kfd/testId/payload로 호출됐는지 확인
    expect(updateTestResultFn).toHaveBeenCalledTimes(1);
    const [type, id, payload] = updateTestResultFn.mock.calls[0];
    expect(type).toBe('kfd');
    expect(id).toBe('t1');
    expect(payload.teacherAnalysis.summary).toBe('새 분석');
    expect(typeof payload.teacherReportGeneratedAt).toBe('string');
  });

  it('AI 실패 시 null을 반환하고 저장을 시도하지 않는다', async () => {
    const test = { id: 't1', teacherAnalysis: null, studentInfo: { grade: 4 }, answers: [], drawing: 'd' };
    const updateTestResultFn = vi.fn();
    const result = await generateKfdTeacherAnalysis(test, vi.fn().mockResolvedValue('망가진 응답'), { updateTestResultFn });
    expect(result).toBeNull();
    expect(updateTestResultFn).not.toHaveBeenCalled();
  });

  it('AI 호출이 예외를 던져도 null을 반환한다', async () => {
    const test = { id: 't1', teacherAnalysis: null, studentInfo: { grade: 4 }, answers: [], drawing: 'd' };
    const callGemini = vi.fn().mockRejectedValue(new Error('network error'));
    const result = await generateKfdTeacherAnalysis(test, callGemini, {});
    expect(result).toBeNull();
  });
});
