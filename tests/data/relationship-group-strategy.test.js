import { describe, expect, it } from 'vitest';
import {
  buildGroupFormationFallbackStrategy,
  buildGroupFormationOutputContract,
  ensureDetailedGroupStrategy,
} from '../../src/data/relationship-group-strategy.js';

const CONTEXT = {
  studentCount: 16,
  groupCount: 4,
  groupSize: 4,
  positiveCount: 31,
  avoidCount: 5,
  considerGender: true,
  considerLearningLevel: true,
};

describe('relationship group strategy', () => {
  it('puts the detailed strategy first and omits unused member reasons', () => {
    const contract = buildGroupFormationOutputContract(CONTEXT);

    expect(contract.indexOf('"overallStrategy"')).toBeLessThan(contract.indexOf('"groups"'));
    expect(contract).toContain('3~5문장');
    expect(contract).toContain('긍정 관계 31개');
    expect(contract).toContain('회피 관계 5개');
    expect(contract).not.toContain('"reason"');
  });

  it('builds a concrete fallback strategy from the class context', () => {
    const strategy = buildGroupFormationFallbackStrategy(CONTEXT);

    expect(strategy).toContain('전체 16명');
    expect(strategy).toContain('4개 모둠');
    expect(strategy).toContain('31개의 긍정 관계');
    expect(strategy).toContain('5개의 회피 관계');
    expect(strategy).toContain('성별');
    expect(strategy).toContain('학습수준');
  });

  it('expands a generic AI strategy but preserves a detailed one', () => {
    const shortResult = ensureDetailedGroupStrategy({ overallStrategy: '균형 있게 구성했습니다.', groups: [] }, CONTEXT);
    expect(shortResult.overallStrategy.length).toBeGreaterThan(180);

    const detailed = '가'.repeat(180);
    const detailedResult = { overallStrategy: detailed, groups: [] };
    expect(ensureDetailedGroupStrategy(detailedResult, CONTEXT)).toBe(detailedResult);
  });
});
