import { describe, it, expect } from 'vitest';
import { EMOTION_CATALOG } from '../../src/data/emotion-catalog.js';
import { EMOTION_CONTENT, getEmotionContent } from '../../src/data/emotion-content.js';

describe('EMOTION_CONTENT — 학습 콘텐츠', () => {
  it('카탈로그의 모든 감정에 콘텐츠가 있다(누락 없음)', () => {
    for (const e of EMOTION_CATALOG) {
      const c = EMOTION_CONTENT[e.name];
      expect(c, `${e.name} 콘텐츠 누락`).toBeDefined();
      expect(typeof c.meaning).toBe('string');
      expect(c.meaning.length).toBeGreaterThan(0);
      expect(Array.isArray(c.examples)).toBe(true);
      expect(c.examples.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('콘텐츠 key는 카탈로그에 없는 유령 감정을 포함하지 않는다', () => {
    const names = new Set(EMOTION_CATALOG.map((e) => e.name));
    for (const key of Object.keys(EMOTION_CONTENT)) {
      expect(names.has(key), `${key}는 카탈로그에 없음`).toBe(true);
    }
  });

  it('서로 다른 감정이 같은 상황 예시를 쓰지 않는다(퀴즈 정답이 둘이 되지 않게)', () => {
    const examples = Object.values(EMOTION_CONTENT).flatMap((content) => content.examples);
    const duplicated = examples.filter((example, index) => examples.indexOf(example) !== index);
    expect(duplicated).toEqual([]);
  });

  it('getEmotionContent: 없는 이름은 빈 기본값', () => {
    expect(getEmotionContent('없는감정')).toEqual({ meaning: '', examples: [] });
  });
});
