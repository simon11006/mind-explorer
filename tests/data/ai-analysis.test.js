import { describe, it, expect } from 'vitest';
import { buildAnalysisPrompt, parseAnalysis } from '../../src/tests/ai-analysis.js';

describe('buildAnalysisPrompt — 종합 해석 프롬프트(순수)', () => {
  const responses = [
    { question: '비가 얼마나 세게 내리나요?', answer: '엄청 세게' },
    { question: '기분이 어때요?', answer: '' },
  ];

  it('검사명·문답·관점·JSON 형식 지시를 포함', () => {
    const p = buildAnalysisPrompt('빗속의 나', responses, '스트레스와 대처 자원');
    expect(p).toContain('빗속의 나');
    expect(p).toContain('비가 얼마나 세게 내리나요?');
    expect(p).toContain('엄청 세게');
    expect(p).toContain('스트레스와 대처 자원');
    expect(p).toContain('JSON');
    expect(p).toContain('summary');
  });

  it('빈 답변은 "(응답 없음)"으로 표기', () => {
    expect(buildAnalysisPrompt('우리 가족', responses)).toContain('(응답 없음)');
  });

  it('가능성 언어/단정 금지 지침 포함', () => {
    expect(buildAnalysisPrompt('우리 가족', responses)).toMatch(/가능성|단정|진단/);
  });
});

describe('parseAnalysis — Gemini 분석 JSON 파싱(순수)', () => {
  it('정상 객체 파싱 + 필드 정규화', () => {
    const a = parseAnalysis('{"summary":"요약입니다","level":"높음","observations":["관찰1","관찰2"],"suggestion":"제안입니다"}');
    expect(a).toEqual({ summary: '요약입니다', level: '높음', observations: ['관찰1', '관찰2'], suggestion: '제안입니다' });
  });
  it('```json 코드펜스/앞뒤 텍스트 허용', () => {
    const a = parseAnalysis('해석:\n```json\n{"summary":"s","level":"보통","observations":[],"suggestion":"t"}\n```\n끝');
    expect(a.summary).toBe('s');
    expect(a.level).toBe('보통');
  });
  it('level이 허용값(높음/보통/낮음) 아니면 빈 문자열', () => {
    expect(parseAnalysis('{"summary":"s","level":"위험","observations":[],"suggestion":""}').level).toBe('');
  });
  it('observations 비배열/누락 → []', () => {
    expect(parseAnalysis('{"summary":"s"}').observations).toEqual([]);
    expect(parseAnalysis('{"summary":"s","observations":"x"}').observations).toEqual([]);
  });
  it('깨진 JSON/객체 아님/빈 입력 → null', () => {
    expect(parseAnalysis('그냥 텍스트')).toBeNull();
    expect(parseAnalysis('{깨진')).toBeNull();
    expect(parseAnalysis('')).toBeNull();
    expect(parseAnalysis(null)).toBeNull();
    expect(parseAnalysis('[1,2]')).toBeNull();
  });
});
