import { describe, it, expect } from 'vitest';
import {
  shuffleArray, isValidSctAnswers, categorizeSctResponses, createFallbackAnalysis, generateBasicAnalysis,
} from '../../src/data/sct-analysis-helpers.js';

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
