import { describe, expect, it } from 'vitest';
import { emotionsForLevel } from '../../src/data/emotion-catalog.js';
import { recommendEmotionFromText } from '../../src/data/emotion-recommendation.js';

describe('recommendEmotionFromText', () => {
  it('현재 학급 감정단어 안에서 가까운 감정을 추천한다', () => {
    const emotions = emotionsForLevel(8);
    const result = recommendEmotionFromText('발표를 해야 해서 계속 떨리고 친구들이 볼까 봐 걱정됐어요.', emotions);
    expect(result.emotion.name).toBe('떨려');
    expect(result.explanation).toContain('떨려');
  });

  it('학급 단계에 없는 감정은 추천하지 않는다', () => {
    const emotions = emotionsForLevel(2);
    const result = recommendEmotionFromText('발표 때문에 계속 떨리고 걱정됐어요.', emotions);
    expect(emotions.map((emotion) => emotion.name)).toContain(result.emotion.name);
    expect(result.emotion.name).not.toBe('떨려');
  });

  it('단서가 적으면 학급 감정 중 안전한 fallback을 반환한다', () => {
    const result = recommendEmotionFromText('오늘 일이 있었어요.', emotionsForLevel(8));
    expect(result).toBeTruthy();
    expect(result.confidence).toBe('low');
    expect(result.explanation).toContain(result.emotion.name);
  });

  it('빈 글이나 감정 목록 없음은 추천하지 않는다', () => {
    expect(recommendEmotionFromText('', emotionsForLevel(8))).toBeNull();
    expect(recommendEmotionFromText('오늘 일이 많았어요.', [])).toBeNull();
  });
});
