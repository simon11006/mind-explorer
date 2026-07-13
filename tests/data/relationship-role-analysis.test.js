import { describe, expect, it } from 'vitest';
import {
  buildFallbackRoleAssignments,
  buildRoleAnalysisOutputContract,
  normalizeRoleAnalysisResult,
} from '../../src/data/relationship-role-analysis.js';

const students = [
  { id: 1, name: '가', personalityData: { extraversion: 5, agreeableness: 3, conscientiousness: 5, neuroticism: 2, openness: 3 }, learningLevel: '상' },
  { id: 2, name: '나', personalityData: { extraversion: 2, agreeableness: 5, conscientiousness: 3, neuroticism: 1, openness: 3 }, learningLevel: '중' },
  { id: 3, name: '다', personalityData: { extraversion: 2, agreeableness: 3, conscientiousness: 5, neuroticism: 3, openness: 2 }, learningLevel: '하' },
  { id: 4, name: '라', personalityData: { extraversion: 4, agreeableness: 3, conscientiousness: 2, neuroticism: 3, openness: 5 }, learningLevel: '중상' },
];
const links = [
  { source: 2, target: 1, type: 'leader' },
  { source: 1, target: 2, type: 'support' },
  { source: 4, target: 2, type: 'trust' },
  { source: 3, target: 4, type: 'play' },
];

describe('relationship role analysis', () => {
  it('requests compact, complete, evidence-based JSON', () => {
    const contract = buildRoleAnalysisOutputContract({ studentIds: [1, 2, 3, 4], considerLearningLevel: true });
    expect(contract.indexOf('overallStrategy')).toBeLessThan(contract.indexOf('roleAssignments'));
    expect(contract).toContain('정확히 한 번씩 모두 포함');
    expect(contract).toContain('실제 수치 2개 이상');
    expect(contract).not.toContain('expectedEffect');
  });

  it('builds fallback assignments from personality and relationship evidence', () => {
    const result = buildFallbackRoleAssignments({ students, links, considerLearningLevel: true });
    expect(result.roleAssignments).toHaveLength(4);
    expect(new Set(result.roleAssignments.map((item) => item.recommendedRoles[0].role)).size).toBe(4);
    expect(result.roleAssignments.every((item) => /\d/.test(item.recommendedRoles[0].reason))).toBe(true);
    expect(result.overallStrategy).toContain('긍정 관계 4건');
  });

  it('normalizes compact AI output and rejects missing students', () => {
    const result = normalizeRoleAnalysisResult({
      overallStrategy: '짧은 전략',
      roleAssignments: students.map((student, index) => ({
        studentId: student.id,
        role: ['리더', '의견조율', '관리·정리', '창의·아이디어'][index],
        priority: 'high',
        reason: '근거 없는 일반적인 설명',
      })),
    }, { students, links, considerLearningLevel: true });
    expect(result.roleAssignments).toHaveLength(4);
    expect(new Set(result.roleAssignments.map((item) => item.recommendedRoles[0].priority)).size).toBeGreaterThan(1);
    expect(result.roleAssignments[0].recommendedRoles[0].reason).toContain('외향성 5점');
    expect(result.overallStrategy.length).toBeGreaterThan(180);

    expect(normalizeRoleAnalysisResult({ roleAssignments: [{ studentId: 1, role: '리더' }] }, { students, links })).toBeNull();
  });
});
