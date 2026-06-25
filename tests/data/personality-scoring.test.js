import { describe, it, expect } from 'vitest';
import {
  cleanMarkdownSymbols, getTopTraits, computeBig5Scores, computeAnswerPatternAnalysis,
  getPersonalityDescription, getDetailedPersonalityDescription,
} from '../../src/data/personality-scoring.js';

describe('cleanMarkdownSymbols', () => {
  it('returns falsy input unchanged', () => {
    expect(cleanMarkdownSymbols('')).toBe('');
    expect(cleanMarkdownSymbols(null)).toBe(null);
  });

  it('strips headings, bold, italic, list markers, numbered lists, code, and links', () => {
    expect(cleanMarkdownSymbols('# 제목')).toBe('제목');
    expect(cleanMarkdownSymbols('**굵게**')).toBe('굵게');
    expect(cleanMarkdownSymbols('*기울임*')).toBe('기울임');
    expect(cleanMarkdownSymbols('- 항목')).toBe('항목');
    expect(cleanMarkdownSymbols('1. 항목')).toBe('항목');
    expect(cleanMarkdownSymbols('`code`')).toBe('code');
    expect(cleanMarkdownSymbols('[링크](http://example.com)')).toBe('링크');
  });

  it('trims surrounding whitespace', () => {
    expect(cleanMarkdownSymbols('  hello  ')).toBe('hello');
  });
});

describe('getTopTraits', () => {
  it('returns the N highest-scoring trait keys, descending', () => {
    const scores = { extraversion: 3, agreeableness: 4.5, conscientiousness: 2, neuroticism: 4, openness: 1 };
    expect(getTopTraits(scores, 2)).toEqual(['agreeableness', 'neuroticism']);
  });
});

describe('computeBig5Scores', () => {
  it('averages per-dimension scores, applying reverse scoring', () => {
    const questions = [
      { dimension: 'extraversion', reverse: false },
      { dimension: 'extraversion', reverse: true },
    ];
    const answers = [4, 2]; // reverse: 6-2=4 -> avg(4,4)=4
    const scores = computeBig5Scores(questions, answers);
    expect(scores.extraversion).toBe(4);
  });

  it('defaults a dimension with no answered questions to 3', () => {
    const questions = [{ dimension: 'extraversion' }];
    const answers = [4];
    const scores = computeBig5Scores(questions, answers);
    expect(scores.openness).toBe(3);
  });

  it('skips questions with an undefined answer', () => {
    const questions = [{ dimension: 'openness' }, { dimension: 'openness' }];
    const answers = [5, undefined];
    expect(computeBig5Scores(questions, answers).openness).toBe(5);
  });
});

describe('computeAnswerPatternAnalysis', () => {
  it('flags extreme-value preference when 1s/5s outnumber 2-3-4s', () => {
    const questions = [{ dimension: 'extraversion' }, { dimension: 'extraversion' }, { dimension: 'extraversion' }];
    const answers = [1, 5, 1];
    const result = computeAnswerPatternAnalysis(answers, questions);
    expect(result).toContain('극단값 선호');
  });

  it('flags moderate-value preference when 2-3-4s outnumber 1s/5s', () => {
    const questions = [{ dimension: 'extraversion' }, { dimension: 'extraversion' }, { dimension: 'extraversion' }];
    const answers = [3, 3, 1];
    const result = computeAnswerPatternAnalysis(answers, questions);
    expect(result).toContain('중간값 선호');
  });

  it('names the most consistent dimension', () => {
    const questions = [
      { dimension: 'extraversion' }, { dimension: 'extraversion' },
      { dimension: 'openness' }, { dimension: 'openness' },
    ];
    // extraversion: [3,3] stdev 0 (most consistent); openness: [1,5] stdev 2 (least consistent)
    const answers = [3, 3, 1, 5];
    const result = computeAnswerPatternAnalysis(answers, questions);
    expect(result).toContain('가장 일관된 영역: 활발한 성격');
    expect(result).toContain('가장 다양한 영역: 새로운 것을 좋아하는 성격');
  });
});

describe('getPersonalityDescription', () => {
  it('returns a short description for a known trait/score band', () => {
    expect(getPersonalityDescription('extraversion', 4.5)).toBe('활발하고 사교적이며 에너지가 넘쳐요');
    expect(getPersonalityDescription('extraversion', 1.0)).toBe('혼자만의 시간을 소중히 여겨요');
  });

  it('returns the generic fallback for an unknown trait', () => {
    expect(getPersonalityDescription('unknown', 3)).toBe('특별한 성격을 가지고 있어요');
  });
});

describe('getDetailedPersonalityDescription', () => {
  it('returns a long-form description for a known trait/score band', () => {
    const result = getDetailedPersonalityDescription('openness', 4.5);
    expect(result).toContain('창의적이고 호기심이 넘치는');
  });

  it('returns the generic fallback for an unknown trait', () => {
    expect(getDetailedPersonalityDescription('unknown', 3)).toBe('독특하고 특별한 성격적 특성을 가지고 있습니다.');
  });
});
