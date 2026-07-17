import { describe, it, expect } from 'vitest';
import {
  cleanMarkdownSymbols, getTopTraits, computeBig5Scores, computeAnswerPatternAnalysis,
  computeBig5FacetScores, computeResponseValidity,
  computeKeyedInconsistency, computeReliabilityReport,
  getPersonalityDescription, getDetailedPersonalityDescription,
  getImprovedPersonalityDescription, generateImprovedTraitDescriptionsFallback,
  generatePersonalityAnalysisFallback,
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

describe('computeBig5FacetScores', () => {
  it('averages per-facet scores with reverse scoring', () => {
    const questions = [
      { dimension: 'extraversion', facet: 'sociability', reverse: false },
      { dimension: 'extraversion', facet: 'sociability', reverse: true },
      { dimension: 'extraversion', facet: 'assertiveness', reverse: false },
    ];
    const answers = [5, 1, 2]; // sociability: (5, 6-1=5) -> 5; assertiveness: 2
    const facets = computeBig5FacetScores(questions, answers);
    expect(facets.extraversion.sociability).toBe(5);
    expect(facets.extraversion.assertiveness).toBe(2);
  });

  it('skips legacy questions without facet metadata', () => {
    const questions = [{ dimension: 'extraversion', reverse: false }];
    expect(computeBig5FacetScores(questions, [5])).toEqual({});
  });
});

describe('computeResponseValidity', () => {
  it('measures longest identical-answer run, extreme/mid rates, and acquiescence', () => {
    const questions = Array(6).fill({ dimension: 'extraversion' });
    const validity = computeResponseValidity([5, 5, 5, 3, 1, 4], questions);
    expect(validity.longestRun).toBe(3);
    expect(validity.extremeRate).toBeCloseTo(4 / 6);
    expect(validity.midRate).toBeCloseTo(1 / 6);
    expect(validity.acquiescence).toBeCloseTo(23 / 6);
    expect(validity.missingCount).toBe(0);
  });

  it('counts missing answers', () => {
    const questions = Array(3).fill({ dimension: 'extraversion' });
    const validity = computeResponseValidity([4, undefined, null], questions);
    expect(validity.answeredCount).toBe(1);
    expect(validity.missingCount).toBe(2);
  });
});

describe('computeKeyedInconsistency', () => {
  const questions = [
    { dimension: 'extraversion', reverse: false },
    { dimension: 'extraversion', reverse: true },
  ];

  it('is near 0 for honest responding (positive high, reversed low)', () => {
    // pos 5, rev raw 1 -> recoded 5 -> diff 0
    expect(computeKeyedInconsistency([5, 1], questions)).toBe(0);
  });

  it('is large for yes-saying (same answer regardless of keying)', () => {
    // pos 5, rev raw 5 -> recoded 1 -> diff 4
    expect(computeKeyedInconsistency([5, 5], questions)).toBe(4);
  });

  it('returns null when no domain has both keyed types', () => {
    expect(computeKeyedInconsistency([5], [{ dimension: 'extraversion', reverse: false }])).toBe(null);
  });
});

describe('computeReliabilityReport', () => {
  const makeQuestions = () => Array.from({ length: 20 }, (_, i) => ({
    dimension: 'extraversion',
    reverse: i % 4 === 3,
  }));

  it('grades consistent, varied responding as high with no reasons', () => {
    const questions = makeQuestions();
    let n = 0;
    const answers = questions.map((q) => {
      if (q.reverse) return 2; // recoded 4 — matches positives
      n++;
      return n % 2 === 0 ? 5 : 4;
    });
    const report = computeReliabilityReport(answers, questions);
    expect(report.grade).toBe('high');
    expect(report.reasons).toEqual([]);
  });

  it('grades an all-identical answer sheet as low (straightline + inconsistent)', () => {
    const questions = makeQuestions();
    const report = computeReliabilityReport(Array(20).fill(5), questions);
    expect(report.grade).toBe('low');
    expect(report.reasons).toContain('straightline');
    expect(report.reasons).toContain('inconsistent');
  });

  it('flags heavy midpoint responding', () => {
    const questions = makeQuestions();
    const report = computeReliabilityReport(Array(20).fill(3), questions);
    expect(report.reasons).toContain('midrate');
  });

  it('flags missing answers as low when over 10%', () => {
    const questions = makeQuestions();
    const answers = Array(20).fill(4);
    answers[0] = undefined;
    answers[1] = undefined;
    answers[2] = undefined;
    const report = computeReliabilityReport(answers, questions);
    expect(report.reasons).toContain('missing');
    expect(report.grade).toBe('low');
  });
});

describe('computeAnswerPatternAnalysis — facet/validity 확장', () => {
  it('includes a facet profile line when questions carry facet metadata', () => {
    const questions = [
      { dimension: 'extraversion', facet: 'sociability', reverse: false },
      { dimension: 'extraversion', facet: 'assertiveness', reverse: false },
    ];
    const result = computeAnswerPatternAnalysis([5, 2], questions);
    expect(result).toContain('하위요인 점수');
    expect(result).toContain('사교성 5.0');
    expect(result).toContain('자기주장 2.0');
  });

  it('flags straight-line responding in the caution line', () => {
    const questions = Array(10).fill({ dimension: 'extraversion' });
    const result = computeAnswerPatternAnalysis(Array(10).fill(3), questions);
    expect(result).toContain('해석 유의점');
    expect(result).toContain('연속');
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

describe('getImprovedPersonalityDescription', () => {
  it('returns the high-band description for a high openness score', () => {
    expect(getImprovedPersonalityDescription('openness', 4.5)).toContain('매우 창의적이고 혁신적인 성격');
  });

  it('reverse-scores neuroticism (low score -> high-stability "very_high" band)', () => {
    // neuroticism 4.5 -> stability = 5-4.5 = 0.5 -> very_low stability band
    // neuroticism 0.5 -> stability = 5-0.5 = 4.5 -> very_high stability band
    const high = getImprovedPersonalityDescription('neuroticism', 4.5);
    const low = getImprovedPersonalityDescription('neuroticism', 0.5);
    expect(high).toContain('매우 민감하고 감정 기복이 큰');
    expect(low).toContain('매우 안정적이고 평온한');
  });
});

describe('generateImprovedTraitDescriptionsFallback', () => {
  it('returns a description for all five Big Five traits, defaulting missing scores to 3', () => {
    const result = generateImprovedTraitDescriptionsFallback({ extraversion: 4.5 });
    expect(Object.keys(result).sort()).toEqual(
      ['agreeableness', 'conscientiousness', 'extraversion', 'neuroticism', 'openness'].sort(),
    );
    expect(result.extraversion).toContain('매우 활발하고 에너지가 넘치며');
  });
});

describe('generatePersonalityAnalysisFallback', () => {
  it('names the single top trait when there is a clear leader', () => {
    const scores = { extraversion: 5, agreeableness: 1, conscientiousness: 1, neuroticism: 1, openness: 1 };
    expect(generatePersonalityAnalysisFallback(scores)).toContain('활발한 성격 면에서 두드러진 특징');
  });

  it('always returns the closing growth sentence', () => {
    const scores = { extraversion: 3, agreeableness: 3, conscientiousness: 3, neuroticism: 3, openness: 3 };
    expect(generatePersonalityAnalysisFallback(scores)).toContain('지속적인 성장이 기대된다');
  });
});
