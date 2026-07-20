import { describe, expect, it } from 'vitest';
import { parsePitrJson, normalizePitrStudentAnalysis, normalizePitrTeacherAnalysis } from '../../src/data/pitr-result-helpers.js';

describe('pitr-result-helpers', () => {
  it('parses fenced JSON responses', () => {
    expect(parsePitrJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });

  it('normalizes student report fields', () => {
    const result = normalizePitrStudentAnalysis({
      studentReport: {
        weatherSummary: '잔잔한 비',
        strengths: '우산',
        encouragement: '좋아요',
        nextSteps: ['말하기'],
      },
    });
    expect(result).toMatchObject({ title: '비 내리는 날 내 마음 탐험 결과', weatherSummary: '잔잔한 비' });
    expect(result.nextSteps).toEqual(['말하기']);
  });

  it('normalizes teacher analysis area schema and risk level', () => {
    const result = normalizePitrTeacherAnalysis({
      summary: '요약',
      areas: { stress: { observed: '비', interpretation: '가설', note: '확인' } },
      riskLevel: 'strange',
    });
    expect(result.riskLevel).toBe('normal');
    expect(result.areas.stress.observed).toBe('비');
    expect(result.areas.pdi).toEqual({ observed: '', interpretation: '', note: '' });
  });
});
