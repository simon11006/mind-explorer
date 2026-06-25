import { describe, it, expect } from 'vitest';
import {
  getWeekKey, calculateMonthPositivityRate, calculateVariance, countWeekdays,
  calculateSafetyScore, calculateParticipationScore, calculatePositivityScore, calculateDiversityScore,
  calculateConsistencyScoreWeekdays, calculateOverallHealth, analyzeLongTermTrends,
  classifyStudent, generateStudentProfiles,
} from '../../src/data/analysis-engine.js';

const classify = (emotion) => {
  const positive = ['행복해', '편안해', '기대돼', '뿌듯해'];
  const negative = ['슬퍼', '화가 나', '걱정돼', '외로워'];
  if (positive.includes(emotion)) return 'positive';
  if (negative.includes(emotion)) return 'negative';
  return 'neutral';
};

describe('getWeekKey', () => {
  it('formats a date as YYYY-Www', () => {
    expect(getWeekKey(new Date(2026, 0, 1))).toBe('2026-W01');
  });
});

describe('calculateMonthPositivityRate', () => {
  it('computes the percentage of positive entries', () => {
    expect(calculateMonthPositivityRate({ positive: 3, negative: 1, neutral: 0 })).toBe(75);
  });

  it('returns 0 when there is no data', () => {
    expect(calculateMonthPositivityRate({ positive: 0, negative: 0, neutral: 0 })).toBe(0);
  });
});

describe('calculateVariance', () => {
  it('returns 0 for an all-identical array', () => {
    expect(calculateVariance([3, 3, 3])).toBe(0);
  });

  it('computes population variance', () => {
    expect(calculateVariance([1, 2, 3, 4])).toBe(1.25);
  });
});

describe('countWeekdays', () => {
  it('counts only Mon-Fri in an inclusive date range', () => {
    // 2026-06-22 is a Monday, 2026-06-28 is a Sunday -> 5 weekdays
    expect(countWeekdays(new Date(2026, 5, 22), new Date(2026, 5, 28))).toBe(5);
  });
});

describe('calculateSafetyScore', () => {
  it('returns 30 with no risk signals', () => {
    expect(calculateSafetyScore({ riskTrend: {} })).toBe(30);
  });

  it('subtracts 1 point per risk signal, floored at 0', () => {
    expect(calculateSafetyScore({ riskTrend: { '2026-01': 10 } })).toBe(20);
    expect(calculateSafetyScore({ riskTrend: { '2026-01': 50 } })).toBe(0);
  });
});

describe('calculateParticipationScore', () => {
  it('returns 0 with no students', () => {
    expect(calculateParticipationScore({ uniqueStudents: 0 }, 0)).toBe(0);
  });

  it('scales participation rate by 0.25, capped at 25', () => {
    expect(calculateParticipationScore({ uniqueStudents: 10 }, 10)).toBe(25);
    expect(calculateParticipationScore({ uniqueStudents: 5 }, 10)).toBe(12.5);
  });
});

describe('calculatePositivityScore', () => {
  it('returns 0 with no records', () => {
    expect(calculatePositivityScore({ totalRecords: 0, emotionDistribution: {} }, classify)).toBe(0);
  });

  it('scores positive+neutral share at 0.25, capped at 25', () => {
    const analysis = { totalRecords: 10, emotionDistribution: { 행복해: 10 } };
    expect(calculatePositivityScore(analysis, classify)).toBe(25);
  });
});

describe('calculateDiversityScore', () => {
  it('scores 2 points per expressed emotion type, capped at 10', () => {
    expect(calculateDiversityScore({ emotionDistribution: { 행복해: 1, 슬퍼: 1 } })).toBe(4);
    expect(calculateDiversityScore({ emotionDistribution: { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 } })).toBe(10);
  });

  it('ignores emotion keys with a zero count', () => {
    expect(calculateDiversityScore({ emotionDistribution: { 행복해: 1, 슬퍼: 0 } })).toBe(2);
  });
});

describe('calculateConsistencyScoreWeekdays', () => {
  it('returns 0 when the analyzed period has no weekdays', () => {
    const sameDay = new Date(2026, 5, 28); // Sunday
    expect(calculateConsistencyScoreWeekdays({ monthlyData: {} }, sameDay)).toBe(0);
  });
});

describe('calculateOverallHealth', () => {
  it('returns 0 with no students', () => {
    expect(calculateOverallHealth({ totalRecords: 5 }, 0, classify)).toBe(0);
  });

  it('returns 0 with no records', () => {
    expect(calculateOverallHealth({ totalRecords: 0 }, 10, classify)).toBe(0);
  });

  it('returns a score between 0 and 100 for a populated analysis', () => {
    const now = new Date(2026, 5, 15);
    const analysis = analyzeLongTermTrends(
      [{ studentNumber: 1, date: '2026-06-10', emotion: '행복해', intensity: 3 }],
      { minDate: new Date(2026, 0, 1), studentCount: 1, classifyEmotion: classify, now },
    );
    const score = calculateOverallHealth(analysis, 1, classify, now);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe('analyzeLongTermTrends', () => {
  const now = new Date(2026, 5, 15); // 2026-06-15

  it('counts total records and unique students', () => {
    const emotionData = [
      { studentNumber: 1, date: '2026-06-10', emotion: '행복해', intensity: 3 },
      { studentNumber: 2, date: '2026-06-11', emotion: '슬퍼', intensity: 5 },
    ];
    const analysis = analyzeLongTermTrends(emotionData, {
      minDate: new Date(2026, 0, 1), studentCount: 2, classifyEmotion: classify, now,
    });
    expect(analysis.totalRecords).toBe(2);
    expect(analysis.uniqueStudents).toBe(2);
  });

  it('counts a negative emotion at max intensity as a risk signal', () => {
    const emotionData = [
      { studentNumber: 1, date: '2026-06-10', emotion: '슬퍼', intensity: 5 },
    ];
    const analysis = analyzeLongTermTrends(emotionData, {
      minDate: new Date(2026, 0, 1), studentCount: 1, classifyEmotion: classify, now,
    });
    expect(analysis.riskTrend['2026-06']).toBe(1);
  });

  it('computes the current positivity rate as a percentage', () => {
    const emotionData = [
      { studentNumber: 1, date: '2026-06-10', emotion: '행복해', intensity: 3 },
      { studentNumber: 1, date: '2026-06-11', emotion: '슬퍼', intensity: 2 },
    ];
    const analysis = analyzeLongTermTrends(emotionData, {
      minDate: new Date(2026, 0, 1), studentCount: 1, classifyEmotion: classify, now,
    });
    expect(analysis.currentPositivityRate).toBe(50);
  });

  it('returns all-zero distributions for empty input', () => {
    const analysis = analyzeLongTermTrends([], {
      minDate: new Date(2026, 0, 1), studentCount: 5, classifyEmotion: classify, now,
    });
    expect(analysis.totalRecords).toBe(0);
    expect(analysis.overallHealth).toBe(0);
  });
});

describe('classifyStudent', () => {
  it('classifies as at-risk with 5+ risk signals', () => {
    const profile = {
      statistics: { riskCount: 5, recentPositiveCount: 0, recentNegativeCount: 0, participationRate: 100 },
      trends: { recentTrend: 0, consistency: 0 },
      recentRecords: [],
    };
    expect(classifyStudent(profile)).toBe('at-risk');
  });

  it('classifies as attention with low participation', () => {
    const profile = {
      statistics: { riskCount: 0, recentPositiveCount: 1, recentNegativeCount: 0, participationRate: 30 },
      trends: { recentTrend: 0, consistency: 0 },
      recentRecords: [],
    };
    expect(classifyStudent(profile)).toBe('attention');
  });

  it('classifies as improving with a positive trend and more positive than negative', () => {
    const profile = {
      statistics: { riskCount: 0, recentPositiveCount: 5, recentNegativeCount: 1, participationRate: 80 },
      trends: { recentTrend: 1, consistency: 0 },
      recentRecords: [],
    };
    expect(classifyStudent(profile)).toBe('improving');
  });

  it('classifies as stable with high consistency, positivity, and participation', () => {
    const profile = {
      statistics: { riskCount: 0, recentPositiveCount: 9, recentNegativeCount: 1, participationRate: 90 },
      trends: { recentTrend: 0, consistency: 90 },
      recentRecords: [],
    };
    expect(classifyStudent(profile)).toBe('stable');
  });

  it('classifies as normal when nothing else matches', () => {
    const profile = {
      statistics: { riskCount: 0, recentPositiveCount: 2, recentNegativeCount: 2, participationRate: 80 },
      trends: { recentTrend: 0, consistency: 50 },
      recentRecords: [],
    };
    expect(classifyStudent(profile)).toBe('normal');
  });
});

describe('generateStudentProfiles', () => {
  const now = new Date(2026, 5, 15);
  const students = [{ number: 1, name: '민수' }, { number: 2, name: '지은' }];

  it('initializes a profile for every student even with no records', () => {
    const profiles = generateStudentProfiles([], students, classify, now);
    expect(Object.keys(profiles)).toEqual(['1', '2']);
    expect(profiles[1].classification).toBe('normal');
  });

  it('aggregates records into the matching student profile', () => {
    const emotionData = [
      { studentNumber: 1, date: '2026-06-10', emotion: '행복해', intensity: 3 },
      { studentNumber: 1, date: '2026-06-11', emotion: '행복해', intensity: 4 },
    ];
    const profiles = generateStudentProfiles(emotionData, students, classify, now);
    expect(profiles[1].statistics.totalRecords).toBe(2);
    expect(profiles[1].statistics.positiveCount).toBe(2);
    expect(profiles[1].statistics.dominantEmotion).toBe('행복해');
  });

  it('ignores records for student numbers not in the students list', () => {
    const emotionData = [{ studentNumber: 99, date: '2026-06-10', emotion: '행복해', intensity: 3 }];
    const profiles = generateStudentProfiles(emotionData, students, classify, now);
    expect(profiles[1].statistics.totalRecords).toBe(0);
    expect(profiles[99]).toBeUndefined();
  });

  it('flags a record as risk when negative and at max intensity within the recent 30 days', () => {
    const emotionData = [{ studentNumber: 1, date: '2026-06-10', emotion: '슬퍼', intensity: 5 }];
    const profiles = generateStudentProfiles(emotionData, students, classify, now);
    expect(profiles[1].statistics.riskCount).toBe(1);
    expect(profiles[1].timeline[0].isRisk).toBe(true);
  });
});
