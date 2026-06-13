import { describe, it, expect } from 'vitest';
import { buildQuestionPrompt, parseAIQuestions } from '../../src/tests/ai-questions.js';

describe('buildQuestionPrompt — 그림 판독 질문 프롬프트(순수)', () => {
  const std = [{ text: '비가 얼마나 세게 내리나요?' }, { text: '기분이 어때요?' }];

  it('검사명·개수·표준질문(겹침 방지)을 포함한다', () => {
    const p = buildQuestionPrompt('빗속의 나', std, 3, 5);
    expect(p).toContain('빗속의 나');
    expect(p).toContain('3~5개');
    expect(p).toContain('비가 얼마나 세게 내리나요?');
    expect(p).toContain('기분이 어때요?');
    expect(p).toContain('겹치'); // 겹침 방지 지시
    expect(p).toContain('JSON 배열');
  });

  it('표준질문이 없으면 "(없음)"', () => {
    expect(buildQuestionPrompt('우리 가족', [], 3, 5)).toContain('(없음)');
  });
});

describe('parseAIQuestions — Gemini 응답 파싱(순수)', () => {
  it('순수 JSON 배열', () => {
    expect(parseAIQuestions('["우산은 무슨 색이야?", "비구름은 어디 있어?"]'))
      .toEqual(['우산은 무슨 색이야?', '비구름은 어디 있어?']);
  });
  it('```json 코드펜스 제거', () => {
    expect(parseAIQuestions('```json\n["a", "b"]\n```')).toEqual(['a', 'b']);
  });
  it('앞뒤 잡텍스트가 있어도 첫 배열만 추출', () => {
    expect(parseAIQuestions('다음 질문이에요:\n["q1","q2"]\n도움이 됐길!')).toEqual(['q1', 'q2']);
  });
  it('객체 배열({text}/{question})도 문자열로', () => {
    expect(parseAIQuestions('[{"text":"t1"},{"question":"q2"}]')).toEqual(['t1', 'q2']);
  });
  it('빈/공백 항목 제거', () => {
    expect(parseAIQuestions('["a", "", "  ", "b"]')).toEqual(['a', 'b']);
  });
  it('배열 아님/깨진 JSON/빈 입력 → []', () => {
    expect(parseAIQuestions('그냥 텍스트')).toEqual([]);
    expect(parseAIQuestions('[깨진')).toEqual([]);
    expect(parseAIQuestions('')).toEqual([]);
    expect(parseAIQuestions(null)).toEqual([]);
    expect(parseAIQuestions('{"a":1}')).toEqual([]);
  });
});
