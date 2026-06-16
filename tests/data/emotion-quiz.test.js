import { describe, it, expect } from 'vitest';
import { buildEmotionQuiz, scoreQuiz, isQuizPassed } from '../../src/data/emotion-quiz.js';
import { emotionsForLevel, nextLevelEmotions } from '../../src/data/emotion-catalog.js';

// 셔플 비활성(항등) — 결정적 검증용
const noShuffle = (arr) => arr.slice();

describe('buildEmotionQuiz', () => {
  it('학습 모드: 새 감정 + coreOf 앵커에서 최대 5문항 생성, 보기 4개', () => {
    const quiz = buildEmotionQuiz({ level: 3, shuffle: noShuffle, count: 5 });
    expect(quiz.length).toBeGreaterThan(0);
    expect(quiz.length).toBeLessThanOrEqual(5);
    for (const q of quiz) {
      expect(typeof q.situation).toBe('string');
      expect(q.situation.length).toBeGreaterThan(0);
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.options.length).toBeLessThanOrEqual(4);
      expect(q.options).toContain(q.answer);       // 정답이 보기에 포함
      expect(new Set(q.options).size).toBe(q.options.length); // 보기 중복 없음
    }
  });

  it('정답은 학습 대상(새 감정 또는 그 coreOf 앵커)에서 나온다', () => {
    const level = 3;
    const newOnes = nextLevelEmotions(level).map((e) => e.name);
    const anchors = nextLevelEmotions(level).map((e) => e.coreOf).filter(Boolean);
    const allowed = new Set([...newOnes, ...anchors]);
    const quiz = buildEmotionQuiz({ level, shuffle: noShuffle, count: 5 });
    for (const q of quiz) expect(allowed.has(q.answer)).toBe(true);
  });

  it('오답 보기(정답 제외)는 해당 단계에서 배운 감정에서 나온다', () => {
    const level = 3;
    const learned = new Set(emotionsForLevel(level).map((e) => e.name));
    const quiz = buildEmotionQuiz({ level, shuffle: noShuffle, count: 5 });
    for (const q of quiz) {
      for (const o of q.options) {
        if (o === q.answer) continue; // 정답은 새로 배우는 감정(아직 미해금)일 수 있음
        expect(learned.has(o)).toBe(true);
      }
    }
  });

  it('복습 모드(최고 단계): 전체 감정에서 5문항', () => {
    const quiz = buildEmotionQuiz({ level: 8, shuffle: noShuffle, count: 5 });
    expect(quiz.length).toBe(5);
  });
});

describe('scoreQuiz / isQuizPassed', () => {
  it('정답 수를 센다', () => {
    const quiz = [
      { answer: 'A', options: ['A', 'B'] },
      { answer: 'B', options: ['A', 'B'] },
    ];
    expect(scoreQuiz(quiz, ['A', 'A'])).toBe(1);
    expect(scoreQuiz(quiz, ['A', 'B'])).toBe(2);
  });

  it('isQuizPassed: 80% 이상이면 통과', () => {
    expect(isQuizPassed(4, 5)).toBe(true);
    expect(isQuizPassed(3, 5)).toBe(false);
    expect(isQuizPassed(5, 5)).toBe(true);
    expect(isQuizPassed(0, 0)).toBe(false);
  });
});
