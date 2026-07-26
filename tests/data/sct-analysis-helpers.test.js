import { describe, it, expect } from 'vitest';
import {
  shuffleArray, isValidSctAnswers, categorizeSctResponses, createFallbackAnalysis, generateBasicAnalysis,
  selectSctQuestions, SCT_QUESTION_COUNTS,
} from '../../src/data/sct-analysis-helpers.js';
import { sctQuestions } from '../../src/data/sct-questions-bank.js';

describe('SCT_QUESTION_COUNTS (문항 수 정책)', () => {
  it('5~6학년은 국내 아동용 SCT 표준(30~33문항) 범위 안에 있다', () => {
    expect(SCT_QUESTION_COUNTS['5']).toBeGreaterThanOrEqual(30);
    expect(SCT_QUESTION_COUNTS['5']).toBeLessThanOrEqual(33);
    expect(SCT_QUESTION_COUNTS['6']).toBeGreaterThanOrEqual(30);
    expect(SCT_QUESTION_COUNTS['6']).toBeLessThanOrEqual(33);
  });

  it('3~4학년은 저학년 부담을 고려해 낮추되 결과 분석 하한(15문항)을 넉넉히 넘는다', () => {
    expect(SCT_QUESTION_COUNTS['3']).toBeGreaterThan(15);
    expect(SCT_QUESTION_COUNTS['3']).toBeLessThan(SCT_QUESTION_COUNTS['4']);
    expect(SCT_QUESTION_COUNTS['4']).toBeLessThan(SCT_QUESTION_COUNTS['5']);
  });

  it('모든 학년 문항 수가 4의 배수라 4개 영역에 균등 배분된다', () => {
    Object.values(SCT_QUESTION_COUNTS).forEach((count) => {
      expect(count % 4).toBe(0);
    });
  });

  it('영역당 필요 문항이 은행 보유량(영역당 12문항)을 넘지 않는다', () => {
    const perCategory = {};
    sctQuestions.forEach((q) => { perCategory[q.category] = (perCategory[q.category] || 0) + 1; });
    const smallestBank = Math.min(...Object.values(perCategory));
    const largestNeed = Math.max(...Object.values(SCT_QUESTION_COUNTS)) / 4;
    expect(largestNeed).toBeLessThanOrEqual(smallestBank);
  });
});

describe('selectSctQuestions', () => {
  it('학년별로 정확히 정책상의 문항 수를 뽑는다', () => {
    ['3', '4', '5', '6'].forEach((grade) => {
      expect(selectSctQuestions(grade, sctQuestions)).toHaveLength(SCT_QUESTION_COUNTS[grade]);
    });
  });

  it('4개 영역에서 균등하게 뽑는다(한 영역으로 쏠리지 않음)', () => {
    const picked = selectSctQuestions('6', sctQuestions);
    const byCategory = {};
    picked.forEach((q) => { byCategory[q.category] = (byCategory[q.category] || 0) + 1; });
    expect(Object.keys(byCategory).sort()).toEqual(['family', 'school', 'self', 'social']);
    const counts = Object.values(byCategory);
    expect(Math.max(...counts) - Math.min(...counts)).toBe(0);
  });

  it('중복 문항 없이 뽑는다', () => {
    const picked = selectSctQuestions('5', sctQuestions);
    expect(new Set(picked.map((q) => q.id)).size).toBe(picked.length);
  });

  it('알 수 없는 학년은 3학년 기준으로 폴백한다', () => {
    expect(selectSctQuestions('99', sctQuestions)).toHaveLength(SCT_QUESTION_COUNTS['3']);
  });
});

describe('shuffleArray', () => {
  it('returns an array with the same elements (order may differ)', () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffleArray(input);
    expect(result).toHaveLength(5);
    expect([...result].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('does not mutate the original array', () => {
    const input = [1, 2, 3];
    shuffleArray(input);
    expect(input).toEqual([1, 2, 3]);
  });

  it('handles an empty array', () => {
    expect(shuffleArray([])).toEqual([]);
  });
});

describe('isValidSctAnswers', () => {
  function buildAnswers(count, value = '나는 학교에서 친구들과 즐겁게 지내요') {
    const answers = {};
    for (let i = 0; i < count; i++) answers[`q${i}`] = value;
    return answers;
  }

  it('rejects when analysisResults is missing or has no summary', () => {
    expect(isValidSctAnswers(null, buildAnswers(15))).toBe(false);
    expect(isValidSctAnswers({}, buildAnswers(15))).toBe(false);
  });

  it('rejects when fewer than 15 answers were given', () => {
    expect(isValidSctAnswers({ summary: 'ok' }, buildAnswers(14))).toBe(false);
  });

  it('accepts 15+ meaningful answers', () => {
    expect(isValidSctAnswers({ summary: 'ok' }, buildAnswers(15))).toBe(true);
  });

  it('rejects when 50% or more answers are meaningless', () => {
    const answers = buildAnswers(15);
    for (let i = 0; i < 8; i++) answers[`q${i}`] = '몰라';
    expect(isValidSctAnswers({ summary: 'ok' }, answers)).toBe(false);
  });
});

describe('categorizeSctResponses', () => {
  const questions = [
    { id: 'q1', category: 'family', text: '우리 가족은', interpretKey: 'k1' },
    { id: 'q2', category: 'school', text: '학교에서 나는', interpretKey: 'k2' },
    { id: 'q3', category: 'family', text: '엄마는', interpretKey: 'k3' },
  ];

  it('buckets answered questions into their declared category', () => {
    const answers = { q1: '화목해요', q2: '즐거워요', q3: '' };
    const result = categorizeSctResponses(questions, answers);
    expect(result.family).toHaveLength(1);
    expect(result.family[0]).toEqual({ question: '우리 가족은', answer: '화목해요', interpretKey: 'k1' });
    expect(result.school).toHaveLength(1);
    expect(result.social).toEqual([]);
    expect(result.self).toEqual([]);
  });

  it('skips questions with no answer or a blank/whitespace-only answer', () => {
    const answers = { q1: '   ', q2: undefined };
    const result = categorizeSctResponses(questions, answers);
    expect(result.family).toEqual([]);
    expect(result.school).toEqual([]);
  });
});

describe('createFallbackAnalysis', () => {
  it('returns "excellent" status when positive keywords dominate', () => {
    const result = createFallbackAnalysis('정말 좋고 행복하고 사랑스럽고 재미있고 즐거운 하루');
    expect(result.categoryStatus.family).toBe('excellent');
  });

  it('returns "needs_attention" status when concern keywords dominate', () => {
    const result = createFallbackAnalysis('너무 싫고 화나고 슬프고 무섭고 걱정되는 하루');
    expect(result.categoryStatus.family).toBe('needs_attention');
  });

  it('returns "good" status as the neutral default', () => {
    const result = createFallbackAnalysis('오늘은 평범한 하루였다');
    expect(result.categoryStatus.family).toBe('good');
  });

  it('always returns the 4 category keys and 3 strengths/suggestions', () => {
    const result = createFallbackAnalysis('아무 내용');
    expect(Object.keys(result.categoryResults)).toEqual(['family', 'social', 'school', 'self']);
    expect(result.strengths).toHaveLength(3);
    expect(result.suggestions).toHaveLength(3);
  });
});

describe('generateBasicAnalysis', () => {
  it('returns the "no responses" shape when every category is empty', () => {
    const result = generateBasicAnalysis({ family: [], social: [], school: [], self: [] });
    expect(result.categoryStatus.family).toBe('needs_attention');
    expect(result.summary).toContain('더 많은 정보가 필요');
  });

  it('marks a category "good" when it has more than 2 responses, otherwise "needs_attention"', () => {
    const result = generateBasicAnalysis({
      family: [1, 2, 3], social: [1], school: [], self: [1, 2, 3, 4],
    });
    expect(result.categoryStatus.family).toBe('good');
    expect(result.categoryStatus.social).toBe('needs_attention');
    expect(result.categoryStatus.school).toBe('needs_attention');
    expect(result.categoryStatus.self).toBe('good');
  });

  it('describes empty categories as insufficient and non-empty ones with substantive text', () => {
    const result = generateBasicAnalysis({ family: [], social: [1], school: [], self: [] });
    expect(result.categoryResults.family).toContain('충분하지 않습니다');
    expect(result.categoryResults.social).not.toContain('충분하지 않습니다');
  });
});
