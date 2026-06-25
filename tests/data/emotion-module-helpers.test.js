import { describe, it, expect } from 'vitest';
import {
  formatDateFromDateObject, formatDateTimeFromDateObject, formatCounselingDate,
  getEmotionsForGrade, detectInappropriateContent, analyzeConversationPattern,
  extractAllergyNumbers, getAllergyName,
} from '../../src/data/emotion-module-helpers.js';

describe('formatDateFromDateObject', () => {
  it('formats a date as YYYY-MM-DD', () => {
    expect(formatDateFromDateObject(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('formatDateTimeFromDateObject', () => {
  it('formats a date-time with a +09:00 offset suffix', () => {
    const result = formatDateTimeFromDateObject(new Date(2026, 5, 25, 14, 30, 9));
    expect(result).toBe('2026-06-25T14:30:09+09:00');
  });
});

describe('formatCounselingDate', () => {
  it('returns Korean "오늘"/"내일" by default', () => {
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(formatCounselingDate(today.toISOString())).toBe('오늘');
    expect(formatCounselingDate(tomorrow.toISOString())).toBe('내일');
  });

  it('returns English "Today"/"Tomorrow" when currentLanguage is en', () => {
    const today = new Date();
    expect(formatCounselingDate(today.toISOString(), 'en')).toBe('Today');
  });

  it('returns Thai date wording for other dates when currentLanguage is th', () => {
    const future = new Date();
    future.setDate(future.getDate() + 10);
    const result = formatCounselingDate(future.toISOString(), 'th');
    expect(result).toMatch(/\d+ (ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)/);
  });

  it('falls back to Korean "M월 D일" for a non-today/tomorrow date with no language set', () => {
    const future = new Date();
    future.setDate(future.getDate() + 10);
    const result = formatCounselingDate(future.toISOString());
    expect(result).toMatch(/\d+월 \d+일/);
  });
});

describe('getEmotionsForGrade', () => {
  const catalog = [
    { name: '행복해', grades: [3, 4] },
    { name: '슬퍼', grades: [5, 6] },
    { name: '편안해', grades: [3, 4, 5, 6] },
  ];

  it('filters the catalog to emotions available for the given grade', () => {
    const result = getEmotionsForGrade(4, catalog);
    expect(result.map((e) => e.name)).toEqual(['행복해', '편안해']);
  });

  it('returns an empty array when no emotion matches the grade', () => {
    expect(getEmotionsForGrade(1, catalog)).toEqual([]);
  });
});

describe('detectInappropriateContent', () => {
  it('detects Korean profanity', () => {
    const result = detectInappropriateContent('너 바보 같아');
    expect(result.detected).toBe(true);
    expect(result.type).toBe('profanity');
  });

  it('detects English profanity', () => {
    const result = detectInappropriateContent('you are stupid');
    expect(result.detected).toBe(true);
    expect(result.type).toBe('profanity');
  });

  it('detects violent/self-harm content when no profanity matched', () => {
    const result = detectInappropriateContent('나는 자살 하고 싶어');
    expect(result.detected).toBe(true);
    expect(result.type).toBe('violence');
  });

  it('returns not-detected for normal messages', () => {
    const result = detectInappropriateContent('오늘 학교에서 친구랑 놀았어요');
    expect(result.detected).toBe(false);
    expect(result.type).toBe('');
  });
});

describe('analyzeConversationPattern', () => {
  it('returns an empty string for no messages', () => {
    expect(analyzeConversationPattern([], 'ko')).toBe('');
    expect(analyzeConversationPattern(null, 'ko')).toBe('');
  });

  it('extracts mentioned topics and emotions in Korean', () => {
    const messages = [
      { role: 'user', content: '학교에서 친구랑 슬프고 힘든 일이 있었어요' },
    ];
    const summary = analyzeConversationPattern(messages, 'ko');
    expect(summary).toContain('친구관계');
    expect(summary).toContain('학교생활');
    expect(summary).toContain('슬픔');
  });

  it('returns English wording when language is en', () => {
    const messages = [{ role: 'user', content: 'I feel happy about my friend' }];
    const summary = analyzeConversationPattern(messages, 'en');
    expect(summary).toContain('Main topics discussed');
  });

  it('returns Thai wording when language is th', () => {
    const messages = [{ role: 'user', content: 'เพื่อน ดีใจ' }];
    const summary = analyzeConversationPattern(messages, 'th');
    expect(summary).toContain('หัวข้อหลักที่พูดคุย');
  });
});

describe('extractAllergyNumbers / getAllergyName', () => {
  it('extracts allergy numbers from "(1.2.5)" style menu notation', () => {
    const meals = [{ menu: ['카레라이스(1.5.6)', '우유(2)'] }];
    expect(extractAllergyNumbers(meals)).toEqual(['1', '2', '5', '6']);
  });

  it('extracts allergy numbers from "1." style menu notation', () => {
    const meals = [{ menu: ['김치찌개 1.5.'] }];
    expect(extractAllergyNumbers(meals)).toEqual(['1', '5']);
  });

  it('returns an empty array when no allergy markers are present', () => {
    expect(extractAllergyNumbers([{ menu: ['그냥 밥'] }])).toEqual([]);
  });

  it('looks up the Korean allergy name by number', () => {
    expect(getAllergyName('2')).toBe('우유');
    expect(getAllergyName(5)).toBe('대두');
  });
});
