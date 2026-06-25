import { describe, it, expect } from 'vitest';
import {
  buildDefaultAnalysisResult, getMissingRequiredFields, normalizeRelationshipStyleKey,
  DEFAULT_STRENGTHS, DEFAULT_MISSIONS,
} from '../../src/data/relationship-analysis-fallback.js';

describe('buildDefaultAnalysisResult', () => {
  it('builds a result object from the style data', () => {
    const style = {
      name: '다리건설자형',
      description: '설명',
      abilities: ['a1', 'a2'],
      practiceMethods: ['p1', 'p2'],
      growthMethods: ['g1', 'g2'],
    };
    const result = buildDefaultAnalysisResult('bridge_builder', style);
    expect(result).toEqual({
      relationshipStyle: 'bridge_builder',
      character: '다리건설자형',
      description: '설명',
      strengths: ['a1', 'a2'],
      missions: ['p1', 'p2'],
      growthTip: 'g1',
      specialMessage: '당신은 정말 멋진 친구예요! 계속해서 좋은 관계를 만들어가세요!',
    });
  });

  it('falls back to default strengths/missions/growthTip when the style is missing those fields', () => {
    const style = { name: '균형잡힌조화자형', description: '설명' };
    const result = buildDefaultAnalysisResult('balanced_harmonizer', style);
    expect(result.strengths).toEqual(DEFAULT_STRENGTHS);
    expect(result.missions).toEqual(DEFAULT_MISSIONS);
    expect(result.growthTip).toContain('친구들과의 관계를 소중히');
  });
});

describe('getMissingRequiredFields', () => {
  it('returns an empty array when all required fields are present', () => {
    const result = {
      relationshipStyle: 'x', character: 'x', description: 'x', strengths: [], missions: [], growthTip: 'x',
    };
    expect(getMissingRequiredFields(result)).toEqual([]);
  });

  it('lists every missing or falsy required field', () => {
    expect(getMissingRequiredFields({ character: 'x' })).toEqual(
      expect.arrayContaining(['relationshipStyle', 'description', 'strengths', 'missions', 'growthTip']),
    );
  });
});

describe('normalizeRelationshipStyleKey', () => {
  it('returns the key unchanged when it is already a valid style', () => {
    expect(normalizeRelationshipStyleKey('quiet_sage')).toBe('quiet_sage');
  });

  it('maps legacy/incorrect AI style keys to a valid style', () => {
    expect(normalizeRelationshipStyleKey('leader')).toBe('creative_leader');
    expect(normalizeRelationshipStyleKey('connector')).toBe('bridge_builder');
    expect(normalizeRelationshipStyleKey('helper')).toBe('caring_angel');
  });

  it('falls back to balanced_harmonizer for a totally unrecognized key', () => {
    expect(normalizeRelationshipStyleKey('nonsense')).toBe('balanced_harmonizer');
  });
});
