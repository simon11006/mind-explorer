import { describe, expect, it, vi } from 'vitest';
import { buildComprehensivePrompt, extractSectionImproved, capScoreByRisk, generateComprehensiveReportV2 } from '../../src/ui/teacher-tests/comprehensiveReport.js';

const STUDENT = { name: '김온유', grade: 4, class: 1, number: 2 };
const SCT = { totalScore: 7, riskLevel: 'normal', overallAssessment: 'SCT 요약' };
const HTP = { totalScore: 6, riskLevel: 'normal', overallAssessment: 'HTP 요약' };

describe('buildComprehensivePrompt', () => {
  it('includes SCT/HTP scores and assessments when only SCT+HTP are given', () => {
    const prompt = buildComprehensivePrompt({ student: STUDENT, sct: SCT, htp: HTP });
    expect(prompt).toContain('SCT 점수: 7/10점');
    expect(prompt).toContain('HTP 점수: 6/10점');
    expect(prompt).toContain('SCT 요약');
    expect(prompt).toContain('HTP 요약');
    expect(prompt).not.toContain('빗속의 사람(PITR) 추가 관찰');
    expect(prompt).not.toContain('가족그림탐험(KFD) 추가 관찰');
  });

  it('adds a PITR section only when pitr analysis is provided', () => {
    const pitr = { summary: 'PITR 요약', riskLevel: 'attention', attentionPoints: ['스트레스 상황에서 위축'] };
    const prompt = buildComprehensivePrompt({ student: STUDENT, sct: SCT, htp: HTP, pitr });
    expect(prompt).toContain('빗속의 사람(PITR) 추가 관찰');
    expect(prompt).toContain('PITR 요약');
    expect(prompt).toContain('스트레스 상황에서 위축');
  });

  it('adds a KFD section only when kfd analysis is provided', () => {
    const kfd = { summary: 'KFD 요약', riskLevel: 'normal', attentionPoints: [] };
    const prompt = buildComprehensivePrompt({ student: STUDENT, sct: SCT, htp: HTP, kfd });
    expect(prompt).toContain('가족그림탐험(KFD) 추가 관찰');
    expect(prompt).toContain('KFD 요약');
  });

  it('includes both PITR and KFD sections when both are provided', () => {
    const pitr = { summary: 'PITR 요약', riskLevel: 'normal', attentionPoints: [] };
    const kfd = { summary: 'KFD 요약', riskLevel: 'normal', attentionPoints: [] };
    const prompt = buildComprehensivePrompt({ student: STUDENT, sct: SCT, htp: HTP, pitr, kfd });
    expect(prompt).toContain('빗속의 사람(PITR) 추가 관찰');
    expect(prompt).toContain('가족그림탐험(KFD) 추가 관찰');
  });
});

describe('extractSectionImproved', () => {
  it('extracts content between === markers', () => {
    const text = '===핵심인사이트===\n내용입니다\n===학생프로필===\n다음 내용';
    expect(extractSectionImproved(text, '핵심인사이트')).toBe('내용입니다');
  });

  it('returns empty string when section is missing', () => {
    expect(extractSectionImproved('===다른섹션===\n내용', '핵심인사이트')).toBe('');
  });

  it('returns empty string for empty input', () => {
    expect(extractSectionImproved('', '핵심인사이트')).toBe('');
  });

  it('strips calculation-explanation noise from 학생프로필 section only', () => {
    const text = '===학생프로필===\n분석 내용 📊 **종합점수 계산 결과** 어쩌구\n===교실전략===\n다음';
    const result = extractSectionImproved(text, '학생프로필');
    expect(result).not.toContain('종합점수');
    expect(result).toContain('분석 내용');
  });
});

describe('capScoreByRisk', () => {
  it('caps score to at most 2 (danger range) when riskLevel is danger', () => {
    expect(capScoreByRisk(8, 'danger')).toBe(2);
    expect(capScoreByRisk(1, 'danger')).toBe(1);
  });

  it('caps score to at most 4 (attention range) when riskLevel is attention', () => {
    expect(capScoreByRisk(8, 'attention')).toBe(4);
    expect(capScoreByRisk(3, 'attention')).toBe(3);
  });

  it('leaves score unchanged for normal/good/excellent or missing riskLevel', () => {
    expect(capScoreByRisk(9, 'normal')).toBe(9);
    expect(capScoreByRisk(9, undefined)).toBe(9);
    expect(capScoreByRisk(9, null)).toBe(9);
  });
});

describe('generateComprehensiveReportV2', () => {
  const AI_RESPONSE = `
===핵심인사이트===
핵심 인사이트 내용
===학생프로필===
**[인지적특성]**
점수: 7
인지 설명
**[정서적특성]**
점수: 6
정서 설명
**[사회적특성]**
점수: 8
사회 설명
**[자아개념]**
점수: 7
자아 설명
===교실전략===
전략 내용
`;

  it('calls the injected callGeminiApi with a prompt containing student name', async () => {
    const callGeminiApi = vi.fn().mockResolvedValue(AI_RESPONSE);
    await generateComprehensiveReportV2({ student: STUDENT, sct: SCT, htp: HTP, callGeminiApi });
    expect(callGeminiApi).toHaveBeenCalledTimes(1);
    expect(callGeminiApi.mock.calls[0][0]).toContain(STUDENT.name);
  });

  it('returns parsed sections, testsIncluded=[sct,htp] when no pitr/kfd given', async () => {
    const callGeminiApi = vi.fn().mockResolvedValue(AI_RESPONSE);
    const result = await generateComprehensiveReportV2({ student: STUDENT, sct: SCT, htp: HTP, callGeminiApi });
    expect(result.keyInsights).toContain('핵심 인사이트 내용');
    expect(result.classroomStrategy).toContain('전략 내용');
    expect(result.testsIncluded).toEqual(['sct', 'htp']);
    expect(result.pitrAnalysis).toBeNull();
    expect(result.kfdAnalysis).toBeNull();
    expect(typeof result.overallScore).toBe('number');
    expect(result.overallRiskLevel).toBeTruthy();
  });

  it('includes pitr/kfd in testsIncluded and caps score when pitr is danger', async () => {
    const callGeminiApi = vi.fn().mockResolvedValue(AI_RESPONSE);
    const pitr = { summary: 'PITR 요약', riskLevel: 'danger', attentionPoints: [] };
    const result = await generateComprehensiveReportV2({ student: STUDENT, sct: SCT, htp: HTP, pitr, callGeminiApi });
    expect(result.testsIncluded).toEqual(['sct', 'htp', 'pitr']);
    expect(result.pitrAnalysis).toEqual(pitr);
    expect(result.overallScore).toBeLessThanOrEqual(3);
    expect(result.overallRiskLevel).toBe('danger');
  });

  it('throws a Korean-friendly error when the AI response is empty', async () => {
    const callGeminiApi = vi.fn().mockResolvedValue('');
    await expect(generateComprehensiveReportV2({ student: STUDENT, sct: SCT, htp: HTP, callGeminiApi }))
      .rejects.toThrow('AI 응답이 비어있습니다');
  });
});
