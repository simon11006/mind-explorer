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
  it('returns balanced_harmonizer for empty or missing choices', () => {
    expect(analyzeRelationshipStyle({}, QUESTIONS)).toBe('balanced_harmonizer');
    expect(analyzeRelationshipStyle(null, QUESTIONS)).toBe('balanced_harmonizer');
  });

  it('ignores choices for question ids that are not in the questions list (treated as no selections)', () => {
    const choices = { unknown_question: friends(3) };
    // Unmatched question ids never reach the scoring switch, so this behaves like an
    // all-empty answer set -- not a special "balanced" case.
    expect(analyzeRelationshipStyle(choices, QUESTIONS)).toBe('growing_sprout');
  });

  it('favors bridge_builder when many friends are selected widely across questions', () => {
    const choices = {
      study: friends(4, 'study'),
      play: friends(4, 'play'),
      support: friends(4, 'support'),
      leader: friends(4, 'leader'),
      trust: friends(4, 'trust'),
    };
    expect(analyzeRelationshipStyle(choices, QUESTIONS)).toBe('bridge_builder');
  });

  it('favors warm_friend when very few, consistently selective friends are chosen', () => {
    const choices = {
      study: friends(1, 'a'),
      play: friends(1, 'a'),
      support: friends(1, 'a'),
    };
    expect(analyzeRelationshipStyle(choices, QUESTIONS)).toBe('warm_friend');
  });

  it('always returns one of the 10 defined relationship style keys', () => {
    const choices = {
      study: friends(2, 'x'),
      play: friends(3, 'y'),
      leader: friends(1, 'z'),
    };
    const result = analyzeRelationshipStyle(choices, QUESTIONS);
    expect(Object.keys(RELATIONSHIP_STYLES)).toContain(result);
  });

  it('falls back to warm_friend for all-empty selections (low totals, few unique friends)', () => {
    const choices = { study: [], play: [], support: [], leader: [], trust: [], avoid: [] };
    expect(analyzeRelationshipStyle(choices, QUESTIONS)).toBe('warm_friend');
  });
});
