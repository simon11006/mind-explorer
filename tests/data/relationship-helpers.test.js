import { describe, it, expect } from 'vitest';
import {
  generateDefaultBig5Scores, extractStudentNumberFromId, getParticipationText,
  getCurrentMonth, createStudentId, validateAllAnswers,
  requiredCompletedCount, isFriendRecommendationAvailable, getRecommendationPendingTexts,
  RECOMMENDATION_MIN_PARTICIPATION_RATE, RECOMMENDATION_MIN_COMPLETED_STUDENTS,
  isRelationshipResultUnlocked, relationshipRecordMonth,
} from '../../src/data/relationship-helpers.js';

describe('generateDefaultBig5Scores', () => {
  it('returns all-50 scores for a non-string or unrecognized type', () => {
    expect(generateDefaultBig5Scores(undefined)).toEqual({
      openness: 50, conscientiousness: 50, extraversion: 50, agreeableness: 50, neuroticism: 50,
    });
    expect(generateDefaultBig5Scores('타입ABC')).toEqual({
      openness: 50, conscientiousness: 50, extraversion: 50, agreeableness: 50, neuroticism: 50,
    });
  });

  it('boosts extraversion for "외향"/"활발" keywords', () => {
    expect(generateDefaultBig5Scores('외향적인 친구').extraversion).toBe(70);
    expect(generateDefaultBig5Scores('활발한 성격').extraversion).toBe(70);
  });

  it('lowers extraversion for "내향"/"조용" keywords', () => {
    expect(generateDefaultBig5Scores('내향적').extraversion).toBe(30);
    expect(generateDefaultBig5Scores('조용한 성격').extraversion).toBe(30);
  });

  it('boosts conscientiousness/openness/agreeableness independently of extraversion', () => {
    const scores = generateDefaultBig5Scores('성실하고 개방적이고 친화적인 외향형');
    expect(scores.conscientiousness).toBe(70);
    expect(scores.openness).toBe(70);
    expect(scores.agreeableness).toBe(70);
    expect(scores.extraversion).toBe(70);
  });
});

describe('extractStudentNumberFromId', () => {
  it('extracts the 4th underscore-separated segment as a number', () => {
    expect(extractStudentNumberFromId('school_4_1_7')).toBe(7);
  });

  it('returns null when the id has fewer than 4 segments', () => {
    expect(extractStudentNumberFromId('school_4_1')).toBeNull();
  });
});

describe('getParticipationText', () => {
  it('renders Korean by default', () => {
    expect(getParticipationText(10, 20, 50)).toContain('10명/20명');
    expect(getParticipationText(10, 20, 50)).toContain('50.0%');
  });

  it('renders English for "en"', () => {
    expect(getParticipationText(10, 20, 50, 'en')).toContain('10 out of 20 students');
  });

  it('renders Thai for "th"', () => {
    expect(getParticipationText(10, 20, 50, 'th')).toContain('10 คนจาก 20 คน');
  });

  it('substitutes safe defaults for missing values', () => {
    expect(getParticipationText(undefined, undefined, undefined)).toContain('0명/?명');
  });
});

describe('getCurrentMonth', () => {
  it('returns a YYYY-MM formatted string matching the current date', () => {
    const now = new Date();
    const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    expect(getCurrentMonth()).toBe(expected);
  });
});

describe('createStudentId', () => {
  it('returns null for missing userInfo', () => {
    expect(createStudentId(null)).toBeNull();
  });

  it('returns null when required fields are missing', () => {
    expect(createStudentId({ school: '한국초', grade: 4 })).toBeNull();
  });

  it('builds school_grade_class_number using studentNumber/class fields', () => {
    expect(createStudentId({ school: '한국초', grade: 4, class: '1', studentNumber: 7 })).toBe('한국초_4_1_7');
  });

  it('falls back to number/className and defaults class to "1"', () => {
    expect(createStudentId({ school: '한국초', grade: 4, number: 7 })).toBe('한국초_4_1_7');
    expect(createStudentId({ school: '한국초', grade: 4, className: '2', number: 7 })).toBe('한국초_4_2_7');
  });
});

describe('validateAllAnswers', () => {
  const questions = [
    { id: 'study', title: '공부 친구', type: 'friend-selection' },
    { id: 'avoid', title: '어려운 친구', type: 'friend-selection' },
    { id: 'extra', title: '선택 문항', optional: true },
  ];

  it('skips optional questions', () => {
    const incomplete = validateAllAnswers(questions, { study: ['f1'], avoid: ['none'] });
    expect(incomplete).toEqual([]);
  });

  it('flags a required question with no answers at all', () => {
    const incomplete = validateAllAnswers(questions, { avoid: ['none'] });
    expect(incomplete).toHaveLength(1);
    expect(incomplete[0].id).toBe('study');
  });

  it('flags a friend-selection question where neither "none" nor a friend was chosen', () => {
    const incomplete = validateAllAnswers(questions, { study: [], avoid: ['none'] });
    expect(incomplete.some((q) => q.id === 'study')).toBe(true);
  });

  it('requires a reason for every avoided friend', () => {
    const answers = { study: ['f1'], avoid: ['f2'], avoidReasons: {} };
    const incomplete = validateAllAnswers(questions, answers);
    expect(incomplete).toHaveLength(1);
    expect(incomplete[0].id).toBe('avoid');
    expect(incomplete[0].message).toContain('이유를 입력');
  });

  it('passes when every avoided friend has a non-empty reason', () => {
    const answers = { study: ['f1'], avoid: ['f2'], avoidReasons: { f2: '같이 활동하기 어려워요' } };
    expect(validateAllAnswers(questions, answers)).toEqual([]);
  });
});

describe('requiredCompletedCount', () => {
  it('returns 0 for a class with no students', () => {
    expect(requiredCompletedCount(0)).toBe(0);
    expect(requiredCompletedCount(undefined)).toBe(0);
  });

  it('uses the participation rate for classes big enough to clear the floor', () => {
    // 25명 * 60% = 15명 (>= 최소 인원 5명)
    expect(requiredCompletedCount(25)).toBe(15);
    expect(requiredCompletedCount(30)).toBe(18);
  });

  it('rounds the rate up so a partial student never counts as met', () => {
    // 22명 * 60% = 13.2 -> 14명
    expect(requiredCompletedCount(22)).toBe(14);
  });

  it('applies the absolute minimum when the rate alone would be too few', () => {
    // 6명 * 60% = 3.6 -> 4명이지만 최소 5명이 우선
    expect(requiredCompletedCount(6)).toBe(RECOMMENDATION_MIN_COMPLETED_STUDENTS);
  });

  it('never asks for more students than the class has', () => {
    expect(requiredCompletedCount(3)).toBe(3);
    expect(requiredCompletedCount(1)).toBe(1);
  });
});

describe('isFriendRecommendationAvailable', () => {
  it('is available once the class clears the participation rate', () => {
    expect(isFriendRecommendationAvailable(15, 25)).toBe(true);
    expect(isFriendRecommendationAvailable(20, 25)).toBe(true);
  });

  it('is unavailable below the participation rate', () => {
    expect(isFriendRecommendationAvailable(14, 25)).toBe(false);
  });

  it('accepts classes that the old 80% rule would have blocked', () => {
    // 25명 중 16명 = 64%. 기존 80%(20명) 기준으로는 막혔다.
    expect(RECOMMENDATION_MIN_PARTICIPATION_RATE).toBeLessThan(80);
    expect(isFriendRecommendationAvailable(16, 25)).toBe(true);
  });

  it('still requires the absolute minimum in a small class', () => {
    expect(isFriendRecommendationAvailable(4, 6)).toBe(false);
    expect(isFriendRecommendationAvailable(5, 6)).toBe(true);
  });

  it('is unavailable with no data at all', () => {
    expect(isFriendRecommendationAvailable(0, 25)).toBe(false);
    expect(isFriendRecommendationAvailable(5, 0)).toBe(false);
    expect(isFriendRecommendationAvailable(undefined, undefined)).toBe(false);
  });
});

describe('getRecommendationPendingTexts', () => {
  it('states the current rate and how many more students are needed (ko)', () => {
    const texts = getRecommendationPendingTexts(10, 25);
    expect(texts.requirementText).toContain('60% 이상');
    expect(texts.goalText).toContain('15명 이상 참여');
    expect(texts.goalText).toContain('5명 더 필요');
  });

  it('never reports a negative remaining count', () => {
    expect(getRecommendationPendingTexts(25, 25).goalText).toContain('0명 더 필요');
  });

  it('falls back to a generic goal when the class size is unknown', () => {
    expect(getRecommendationPendingTexts(0, 0).goalText).toBe('<strong>목표:</strong> 더 많은 반 친구들의 참여가 필요해요');
  });

  it('localizes to English and Thai', () => {
    expect(getRecommendationPendingTexts(10, 25, 'en').requirementText).toContain('more than 60%');
    expect(getRecommendationPendingTexts(10, 25, 'en').goalText).toContain('15 or more participants');
    expect(getRecommendationPendingTexts(10, 25, 'th').requirementText).toContain('60%');
  });
});

describe('검사 기록의 교우관계 결과 잠금', () => {
  it('이번 달은 반 친구들이 모두 마쳐야 열린다(기존 정책)', () => {
    expect(isRelationshipResultUnlocked({ recordMonth: '2026-09', currentMonth: '2026-09', allCompleted: false })).toBe(false);
    expect(isRelationshipResultUnlocked({ recordMonth: '2026-09', currentMonth: '2026-09', allCompleted: true })).toBe(true);
  });

  it('지난달 검사는 한 명이 빠졌어도 열린다(더 기다려도 끝나지 않으므로)', () => {
    expect(isRelationshipResultUnlocked({ recordMonth: '2026-07', currentMonth: '2026-09', allCompleted: false })).toBe(true);
    expect(isRelationshipResultUnlocked({ recordMonth: '2025-12', currentMonth: '2026-01', allCompleted: false })).toBe(true);
  });

  it('검사 달은 저장된 month를 우선하고, 없으면 한국 시간으로 계산한다', () => {
    expect(relationshipRecordMonth({ month: '2026-03' }, new Date('2026-04-01T00:00:00Z'))).toBe('2026-03');
    // 한국 시간 4월 1일 오전 8시 = UTC 3월 31일 23시
    expect(relationshipRecordMonth({}, new Date('2026-03-31T23:00:00Z'))).toBe('2026-04');
    expect(relationshipRecordMonth({}, new Date('invalid'))).toBe('');
  });
});
