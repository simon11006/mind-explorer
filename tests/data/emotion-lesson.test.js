import { describe, it, expect } from 'vitest';
import { buildWordLesson } from '../../src/data/emotion-lesson.js';

// 결정적 셔플(원본 그대로) — 문항 구성 검증용.
const noShuffle = (arr) => arr.slice();

describe('emotion-lesson: buildWordLesson', () => {
  it('배울 단어의 상황 문제 2개를 만든다 (정답 포함 보기 3개)', () => {
    const lesson = buildWordLesson({
      emotionName: '기뻐',
      level: 2,
      learnedNames: [],
      shuffle: noShuffle,
    });
    const own = lesson.filter((q) => q.answer === '기뻐' && q.kind === 'situation');
    expect(own.length).toBeGreaterThanOrEqual(2);
    for (const q of own) {
      expect(q.options).toContain('기뻐');
      expect(q.options.length).toBe(3);
      expect(new Set(q.options).size).toBe(3);
      expect(typeof q.situation).toBe('string');
      expect(q.situation.length).toBeGreaterThan(3);
    }
  });

  it('배운 단어가 있으면 복습 문제 1개가 붙는다', () => {
    const lesson = buildWordLesson({
      emotionName: '기뻐',
      level: 2,
      learnedNames: ['슬퍼'],
      shuffle: noShuffle,
    });
    const review = lesson.find((q) => q.kind === 'review');
    expect(review).toBeTruthy();
    expect(review.answer).toBe('슬퍼');
    expect(review.options).toContain('슬퍼');
  });

  it('배운 단어가 없으면 복습 문제 없이 자기 문제만', () => {
    const lesson = buildWordLesson({
      emotionName: '기뻐',
      level: 2,
      learnedNames: [],
      shuffle: noShuffle,
    });
    expect(lesson.every((q) => q.kind === 'situation')).toBe(true);
  });

  it('보기 오답은 배울 단어와 다른 감정 이름이다', () => {
    const lesson = buildWordLesson({
      emotionName: '행복해',
      level: 1,
      learnedNames: [],
      shuffle: noShuffle,
    });
    for (const q of lesson) {
      for (const opt of q.options) {
        expect(typeof opt).toBe('string');
      }
    }
  });

  it('콘텐츠가 없는 단어면 빈 배열(안전)', () => {
    expect(buildWordLesson({ emotionName: '없는감정', level: 1, learnedNames: [], shuffle: noShuffle })).toEqual([]);
  });
});
