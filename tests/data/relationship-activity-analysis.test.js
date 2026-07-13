import { describe, expect, it } from 'vitest';
import {
  buildActivityAnalysisOutputContract,
  buildFallbackActivityAnalysis,
  normalizeActivityAnalysisResult,
} from '../../src/data/relationship-activity-analysis.js';

const data = {
  totalStudents: 16,
  positiveRelationships: 160,
  mutualRelationships: 19,
  avoidRelationships: 14,
  isolatedStudents: 1,
  isolatedStudentIds: [5],
  highlyAvoidedStudents: [{ id: 5, count: 6 }],
};

describe('relationship activity analysis', () => {
  it('requires actual class metrics and safe activities', () => {
    const contract = buildActivityAnalysisOutputContract(data);
    expect(contract.indexOf('overallRecommendation')).toBeLessThan(contract.indexOf('activities'));
    expect(contract).toContain('회피 관계 14건');
    expect(contract).toContain('고립 위험 학생 1명');
    expect(contract).toContain('공개 지목·강제 사과·강제 친밀감 형성은 금지');
  });

  it('builds a class-specific fallback instead of fixed generic activities', () => {
    const result = buildFallbackActivityAnalysis(data);
    expect(result.overallRecommendation).toContain('5번(6회)');
    expect(result.activities[0].description).toContain('상호 관계 19쌍');
    expect(result.activities[1].description).toContain('5번 학생');
    expect(result.activities.every((activity) => activity.steps.length === 5)).toBe(true);
  });

  it('normalizes two complete activities and enriches a short recommendation', () => {
    const input = {
      overallRecommendation: '짧은 추천',
      activities: [0, 1].map((index) => ({
        title: `활동 ${index + 1}`,
        description: '학급 관계 수치를 반영한 활동입니다.',
        materials: '카드, 기록지',
        steps: ['하나', '둘', '셋', '넷'],
        expectedEffect: '대화 증가. 협력 향상. 관계 안정',
      })),
    };
    const result = normalizeActivityAnalysisResult(input, data);
    expect(result.activities).toHaveLength(2);
    expect(result.activities[0].category).toBe('소통·협력 증진');
    expect(result.overallRecommendation.length).toBeGreaterThan(180);
    expect(normalizeActivityAnalysisResult({ activities: [input.activities[0]] }, data)).toBeNull();
  });
});
