import { describe, expect, it } from 'vitest';
import {
  buildGroupFormationFallbackStrategy,
  buildGroupFormationOutputContract,
  buildManualPlacementInstructions,
  assignFallbackGroupRoles,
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

  it('assigns varied roles when the local fallback creates a group', () => {
    const members = [
      { id: 1, personalityData: { extraversion: 3, conscientiousness: 3 } },
      { id: 2, personalityData: { extraversion: 5, conscientiousness: 2 } },
      { id: 3, personalityData: { extraversion: 2, conscientiousness: 5 } },
      { id: 4, personalityData: { extraversion: 1, conscientiousness: 1 } },
    ];
    const roles = assignFallbackGroupRoles(members, [{ source: 1, target: 1, type: 'leader' }]);

    expect(roles.get(1)).toBe('모둠장');
    expect([...roles.values()].sort()).toEqual(['기록자', '도우미', '모둠장', '발표자'].sort());
  });

  it('expands a generic AI strategy but preserves a detailed one', () => {
    const shortResult = ensureDetailedGroupStrategy({ overallStrategy: '균형 있게 구성했습니다.', groups: [] }, CONTEXT);
    expect(shortResult.overallStrategy.length).toBeGreaterThan(180);

    const detailed = '가'.repeat(180);
    const detailedResult = { overallStrategy: detailed, groups: [] };
    expect(ensureDetailedGroupStrategy(detailedResult, CONTEXT)).toBe(detailedResult);
  });
});

describe('buildManualPlacementInstructions', () => {
  const students = [
    { id: 1, name: '권율' },
    { id: 2, name: '지우' },
  ];

  it('groupSizes가 있으면 모둠별 인원 표를 만든다', () => {
    const text = buildManualPlacementInstructions({ groupSizes: [3, 5, 4], pins: [], students });
    expect(text).toContain('모둠 인원 지정');
    expect(text).toContain('1모둠: 3명');
    expect(text).toContain('2모둠: 5명');
    expect(text).toContain('3모둠: 4명');
  });

  it('pins가 있으면 학생별 지정 모둠 목록을 만든다', () => {
    const text = buildManualPlacementInstructions({
      groupSizes: null,
      pins: [{ studentId: 1, groupNumber: 2 }],
      students,
    });
    expect(text).toContain('수동 배치');
    expect(text).toContain('1번 권율');
    expect(text).toContain('2모둠');
  });

  it('groupSizes와 pins가 모두 없으면 빈 문자열을 돌려준다', () => {
    expect(buildManualPlacementInstructions({ groupSizes: null, pins: [], students })).toBe('');
  });

  it('groupSizes와 pins가 함께 있으면 두 섹션 모두 포함한다', () => {
    const text = buildManualPlacementInstructions({
      groupSizes: [3, 3],
      pins: [{ studentId: 2, groupNumber: 1 }],
      students,
    });
    expect(text).toContain('모둠 인원 지정');
    expect(text).toContain('수동 배치');
    expect(text).toContain('2번 지우');
  });
});

describe('buildGroupFormationOutputContract — groupSizes 지정', () => {
  it('groupSizes가 있으면 정확한 인원수를 요구하고 groupSize±1 문구는 쓰지 않는다', () => {
    const contract = buildGroupFormationOutputContract({ ...CONTEXT, groupSizes: [3, 5, 4, 4] });
    expect(contract).toContain('정확히');
    expect(contract).not.toContain('나눈 나머지');
  });
});
