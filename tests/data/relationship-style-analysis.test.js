import { describe, it, expect } from 'vitest';
import {
  RELATIONSHIP_STYLES, analyzeRelationshipStyle, getRelationshipStyleData,
} from '../../src/data/relationship-style-analysis.js';

const QUESTIONS = [
  { id: 'study', category: 'academic' },
  { id: 'play', category: 'social' },
  { id: 'support', category: 'emotional' },
  { id: 'leader', category: 'leadership' },
  { id: 'trust', category: 'intimacy' },
  { id: 'avoid', category: 'negative' },
];

function friends(count, prefix = 'f') {
  return Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i}` }));
}

describe('getRelationshipStyleData', () => {
  it('returns the matching style entry for a known key', () => {
    expect(getRelationshipStyleData('quiet_sage')).toBe(RELATIONSHIP_STYLES.quiet_sage);
  });

  it('falls back to balanced_harmonizer for an unknown key', () => {
    expect(getRelationshipStyleData('nonsense')).toBe(RELATIONSHIP_STYLES.balanced_harmonizer);
  });
});

describe('analyzeRelationshipStyle', () => {
  // 판정 규칙 자체는 relationship-style-classifier.test.js가 고정한다. 여기서는 위임만 확인.
  it('delegates to the rule-based classifier and always returns one of the 10 keys', () => {
    const choices = { study: friends(2, 'x'), play: friends(3, 'y'), leader: friends(1, 'z') };
    expect(Object.keys(RELATIONSHIP_STYLES)).toContain(analyzeRelationshipStyle(choices, QUESTIONS));
    expect(analyzeRelationshipStyle(null, QUESTIONS)).toBe('growing_sprout'); // 고른 친구 없음
  });

  it('uses personality scores when given', () => {
    const choices = { study: ['a', 'b'], play: ['c', 'd', 'e'], support: ['f', 'g'], leader: ['a', 'h'], trust: ['c', 'b'] };
    const outgoingCurious = { extraversion: 4.8, agreeableness: 3.7, conscientiousness: 3.5, neuroticism: 3, openness: 4.9 };
    expect(analyzeRelationshipStyle(choices, QUESTIONS, outgoingCurious)).toBe('active_explorer');
  });
});
