import { describe, it, expect } from 'vitest';
import {
  generateDefaultBig5Scores, extractStudentNumberFromId, getParticipationText,
  getCurrentMonth, createStudentId, validateAllAnswers,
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
