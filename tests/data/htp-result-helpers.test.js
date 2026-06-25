import { describe, it, expect } from 'vitest';
import {
  getExplorerInstructions, calculateSimilarity, isInvalidAnswer,
  getPositiveFindings, getChallengingFindings, getRecommendations,
  getComprehensiveAnalysis, getCaptainMessage, analyzeDrawingComplexity,
} from '../../src/data/htp-result-helpers.js';

describe('getExplorerInstructions', () => {
  it('returns Korean defaults for each drawing type with no t function', () => {
    expect(getExplorerInstructions('house').title).toContain('집 그리기');
    expect(getExplorerInstructions('tree').title).toContain('나무 그리기');
    expect(getExplorerInstructions('person').title).toContain('사람 그리기');
  });

  it('falls back to house instructions for an unknown type', () => {
    expect(getExplorerInstructions('unknown')).toEqual(getExplorerInstructions('house'));
  });

  it('routes through t when provided, falling back to default if t returns the key unchanged', () => {
    const t = (key) => (key === 'htp.drawing.titles.house' ? '커스텀 제목' : key);
    expect(getExplorerInstructions('house', t).title).toBe('커스텀 제목');
    expect(getExplorerInstructions('house', t).subtext).toContain('자유롭게 그려봐');
  });

  it('falls back to default when t throws', () => {
    const t = () => { throw new Error('translation failure'); };
    expect(getExplorerInstructions('house', t).title).toContain('집 그리기');
  });
});

describe('calculateSimilarity', () => {
  it('returns 1 for identical strings', () => {
    expect(calculateSimilarity('hello world', 'hello world')).toBe(1);
  });

  it('returns 0 for completely different strings', () => {
    expect(calculateSimilarity('hello world', 'foo bar')).toBe(0);
  });

  it('is case-insensitive and trims whitespace', () => {
    expect(calculateSimilarity('  Hello World  ', 'hello world')).toBe(1);
  });

  it('returns a partial score for partially overlapping strings', () => {
    expect(calculateSimilarity('hello world today', 'hello world tomorrow')).toBeCloseTo(4 / 6);
  });
});

describe('isInvalidAnswer', () => {
  it('rejects non-string or empty input', () => {
    expect(isInvalidAnswer(null)).toBe(true);
    expect(isInvalidAnswer(undefined)).toBe(true);
    expect(isInvalidAnswer('')).toBe(true);
  });

  it('rejects answers shorter than 2 characters', () => {
    expect(isInvalidAnswer('a')).toBe(true);
  });

  it('rejects numbers-only or letters-only short answers', () => {
    expect(isInvalidAnswer('1234')).toBe(true);
    expect(isInvalidAnswer('abcd')).toBe(true);
  });

  it('rejects the same character repeated 4+ times', () => {
    expect(isInvalidAnswer('ㅋㅋㅋㅋ')).toBe(true);
  });

  it('rejects keyboard-mash patterns', () => {
    expect(isInvalidAnswer('asdf 키보드')).toBe(true);
  });

  it('rejects meaningless interjection repeats', () => {
    expect(isInvalidAnswer('하하하하')).toBe(true);
  });

  it('accepts a meaningful Korean sentence', () => {
    expect(isInvalidAnswer('집에 가족이 다같이 있어서 행복해요')).toBe(false);
  });
});

describe('getPositiveFindings', () => {
  it('uses comprehensive.positiveFindings when present', () => {
    const result = { comprehensive: { positiveFindings: ['a', 'b', 'c', 'd', 'e'] } };
    expect(getPositiveFindings(result)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('falls back to comprehensive.strengths when positiveFindings is missing', () => {
    const result = { comprehensive: { strengths: ['x', 'y'] } };
    expect(getPositiveFindings(result)).toEqual(['x', 'y']);
  });

  it('falls back to the hardcoded Korean defaults with no analysis and no t', () => {
    expect(getPositiveFindings(null)).toHaveLength(4);
    expect(getPositiveFindings(null)[0]).toContain('차분하고 신중');
  });

  it('uses t-provided defaults when available', () => {
    const t = (key) => (key === 'htp.result.defaultAnalysis.positiveFindings' ? ['t1', 't2'] : key);
    expect(getPositiveFindings(null, t)).toEqual(['t1', 't2']);
  });
});

describe('getChallengingFindings', () => {
  it('uses comprehensive.challengingFindings when present', () => {
    const result = { comprehensive: { challengingFindings: ['a', 'b'] } };
    expect(getChallengingFindings(result)).toEqual(['a', 'b']);
  });

  it('expands developmentAreas with default fillers up to 4 items', () => {
    const result = { comprehensive: { developmentAreas: ['고유항목1'] } };
    const findings = getChallengingFindings(result);
    expect(findings).toHaveLength(4);
    expect(findings[0]).toBe('고유항목1');
  });

  it('falls back to hardcoded defaults with no analysis', () => {
    expect(getChallengingFindings(null)).toHaveLength(4);
  });
});

describe('getRecommendations', () => {
  it('uses comprehensive.recommendations when present', () => {
    const result = { comprehensive: { recommendations: ['r1'] } };
    expect(getRecommendations(result)).toEqual(['r1']);
  });

  it('falls back to hardcoded defaults with no analysis', () => {
    expect(getRecommendations(null)).toHaveLength(3);
  });
});

describe('getComprehensiveAnalysis', () => {
  it('replaces 2nd-person pronouns with the student name', () => {
    const result = { comprehensive: { overallMindState: '네가 너는 너의 모습을 보여줘' } };
    const html = getComprehensiveAnalysis(result, '민수');
    expect(html).toContain('민수님이');
    expect(html).toContain('민수님은');
    expect(html).toContain('민수님의');
  });

  it('uses the hardcoded default analysis text when missing', () => {
    const html = getComprehensiveAnalysis(null, '민수');
    expect(html).toContain('민수님은 전반적으로 안정된 정서적 발달');
  });
});

describe('getCaptainMessage', () => {
  it('strips boilerplate greeting/signature phrases from the AI letter', () => {
    const result = { comprehensive: { encouragementLetter: '안녕하세요, 탐험대님! 잘 했어요. -마음탐험대 대장-' } };
    const message = getCaptainMessage(result, '민수');
    expect(message).not.toContain('안녕하세요');
    expect(message).not.toContain('마음탐험대 대장');
  });

  it('falls back to the hardcoded default letter with the student name when missing', () => {
    const message = getCaptainMessage(null, '민수');
    expect(message).toContain('민수님의 특별한 마음을 발견');
  });
});

describe('analyzeDrawingComplexity', () => {
  it('flags a drawing as too simple when the base64 payload is under 2000 chars', () => {
    const imageData = `data:image/png;base64,${'a'.repeat(100)}`;
    const result = analyzeDrawingComplexity(imageData);
    expect(result.isTooSimple).toBe(true);
    expect(result.reason).toContain('너무 적음');
  });

  it('does not flag a drawing with a long enough base64 payload', () => {
    const imageData = `data:image/png;base64,${'a'.repeat(3000)}`;
    const result = analyzeDrawingComplexity(imageData);
    expect(result.isTooSimple).toBe(false);
    expect(result.dataLength).toBe(3000);
  });

  it('returns the "분석 오류" fallback shape when given malformed input', () => {
    const result = analyzeDrawingComplexity(null);
    expect(result).toEqual({ isTooSimple: false, reason: '분석 오류', dataLength: 0 });
  });
});
