import { describe, it, expect } from 'vitest';
import {
  parseKfdJson, normalizeStudentAnalysis, normalizeTeacherAnalysis,
} from '../../src/data/kfd-result-helpers.js';

describe('kfd-result-helpers', () => {
  it('마크다운 펜스에 감싸인 JSON을 파싱한다', () => {
    expect(parseKfdJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseKfdJson('{"a":1}')).toEqual({ a: 1 });
    expect(parseKfdJson('앞말 {"a":1} 뒷말')).toEqual({ a: 1 });
    expect(parseKfdJson('not json')).toBeNull();
  });
  it('학생 분석 누락 필드를 안전한 기본값으로 채운다', () => {
    const r = normalizeStudentAnalysis({ greeting: '안녕' });
    expect(r.greeting).toBe('안녕');
    expect(Array.isArray(r.familyStrengths)).toBe(true);
    expect(typeof r.heartMessage).toBe('string');
    expect(typeof r.cheerMessage).toBe('string');
  });
  it('교사 분석의 riskLevel이 유효하지 않으면 normal로 강제한다', () => {
    const r = normalizeTeacherAnalysis({ riskLevel: '진단불가' });
    expect(r.riskLevel).toBe('normal');
    expect(r.areas.actions.observed).toBeTypeOf('string');
    expect(r.safetyNote).toBe('');
  });
  it('null 입력이면 null을 반환한다(호출측 폴백 유도)', () => {
    expect(normalizeStudentAnalysis(null)).toBeNull();
    expect(normalizeTeacherAnalysis(null)).toBeNull();
  });
});
