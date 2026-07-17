import { describe, it, expect } from 'vitest';
import {
  getPersonalityQuestions, getPersonalityQuestionsForAnswerCount,
  PERSONALITY_ITEMS_V2, PERSONALITY_ITEMS_V1,
} from '../../src/data/personality-questions-bank.js';

const DOMAINS = ['extraversion', 'agreeableness', 'conscientiousness', 'neuroticism', 'openness'];

describe('PERSONALITY_ITEMS_V2 (현행 60문항)', () => {
  it('총 60문항, 요인당 12문항이다', () => {
    expect(PERSONALITY_ITEMS_V2).toHaveLength(60);
    DOMAINS.forEach((domain) => {
      expect(PERSONALITY_ITEMS_V2.filter((q) => q.dimension === domain)).toHaveLength(12);
    });
  });

  it('요인마다 하위요인(facet) 3개 × 4문항으로 구성된다', () => {
    DOMAINS.forEach((domain) => {
      const facets = {};
      PERSONALITY_ITEMS_V2.filter((q) => q.dimension === domain).forEach((q) => {
        facets[q.facet] = (facets[q.facet] || 0) + 1;
      });
      expect(Object.keys(facets)).toHaveLength(3);
      Object.values(facets).forEach((count) => expect(count).toBe(4));
    });
  });

  it('하위요인마다 역채점 문항이 정확히 1개다(총 15개)', () => {
    expect(PERSONALITY_ITEMS_V2.filter((q) => q.reverse)).toHaveLength(15);
    const byFacet = {};
    PERSONALITY_ITEMS_V2.forEach((q) => {
      const key = `${q.dimension}.${q.facet}`;
      byFacet[key] = (byFacet[key] || 0) + (q.reverse ? 1 : 0);
    });
    Object.values(byFacet).forEach((reversedCount) => expect(reversedCount).toBe(1));
  });

  it('E→A→C→N→O 순환 배치라 같은 요인이 연속으로 나오지 않는다', () => {
    for (let i = 0; i < PERSONALITY_ITEMS_V2.length; i++) {
      expect(PERSONALITY_ITEMS_V2[i].dimension).toBe(DOMAINS[i % 5]);
    }
  });

  it('문항 텍스트가 전부 고유하다', () => {
    const texts = PERSONALITY_ITEMS_V2.map((q) => q.text);
    expect(new Set(texts).size).toBe(texts.length);
  });
});

describe('PERSONALITY_ITEMS_V1 (레거시 44문항)', () => {
  it('총 44문항, 역채점 7개다', () => {
    expect(PERSONALITY_ITEMS_V1).toHaveLength(44);
    expect(PERSONALITY_ITEMS_V1.filter((q) => q.reverse)).toHaveLength(7);
  });

  it('정서성 역채점 키가 올바르다("스트레스를 잘 이겨낸다"만 역채점)', () => {
    const overcome = PERSONALITY_ITEMS_V1.find((q) => q.text === '스트레스를 잘 이겨낸다');
    const hurt = PERSONALITY_ITEMS_V1.find((q) => q.text === '마음이 쉽게 상한다');
    expect(overcome.reverse).toBe(true);
    expect(hurt.reverse).toBe(false);
  });
});

describe('getPersonalityQuestionsForAnswerCount', () => {
  it('44개 답안에는 v1 문항표를 돌려준다', () => {
    const questions = getPersonalityQuestionsForAnswerCount(44);
    expect(questions).toHaveLength(44);
    expect(questions[0].text).toBe('나는 새로운 친구를 쉽게 사귄다');
    expect(questions[34].reverse).toBe(true);
  });

  it('그 외 답안 수에는 현행 v2 문항표를 돌려준다', () => {
    expect(getPersonalityQuestionsForAnswerCount(60)).toHaveLength(60);
    expect(getPersonalityQuestionsForAnswerCount(0)).toHaveLength(60);
  });
});

describe('getPersonalityQuestions', () => {
  it('번역 배열 길이가 문항 수와 일치할 때만 번역 텍스트를 사용한다', () => {
    const translated = Array.from({ length: 60 }, (_, i) => `Q${i}`);
    globalThis.window = { t: (key) => (key === 'personality.questions' ? translated : null) };
    try {
      expect(getPersonalityQuestions()[0].text).toBe('Q0');
      globalThis.window.t = () => Array(44).fill('stale');
      expect(getPersonalityQuestions()[0].text).toBe('나는 새로운 친구를 쉽게 사귄다');
    } finally {
      delete globalThis.window;
    }
  });

  it('dimension/facet/reverse 메타데이터를 그대로 전달한다', () => {
    const questions = getPersonalityQuestions();
    expect(questions[0]).toMatchObject({ dimension: 'extraversion', facet: 'sociability', reverse: false });
    expect(questions[15]).toMatchObject({ dimension: 'extraversion', reverse: true });
  });
});
