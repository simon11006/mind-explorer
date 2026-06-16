import { describe, it, expect } from 'vitest';
import { groupEmotionsByFamily, emotionGridDensityTier } from '../../src/data/emotion-grid.js';

const E = (name, family, energy = 0, valence = 0) => ({ name, family, energy, valence });

describe('groupEmotionsByFamily', () => {
  it('가족 순서 joy→calm→sad→anger→worry→neutral, 빈 가족 생략', () => {
    const list = [E('a', 'sad'), E('b', 'joy'), E('c', 'neutral')];
    const g = groupEmotionsByFamily(list);
    expect(g.map((z) => z.family)).toEqual(['joy', 'sad', 'neutral']);
    expect(g[0].label).toContain('기쁘');
  });

  it('가족 내부는 에너지 내림차순, 같으면 불쾌→유쾌', () => {
    const list = [E('a', 'joy', 1, 2), E('b', 'joy', 2, 0), E('c', 'joy', 1, -1)];
    const g = groupEmotionsByFamily(list);
    expect(g[0].emotions.map((e) => e.name)).toEqual(['b', 'c', 'a']);
  });

  it('family 없으면 neutral로 안전 배치', () => {
    const g = groupEmotionsByFamily([E('x', undefined), E('y', 'weird')]);
    expect(g).toHaveLength(1);
    expect(g[0].family).toBe('neutral');
    expect(g[0].emotions.map((e) => e.name).sort()).toEqual(['x', 'y']);
  });

  it('빈/널 입력은 빈 배열', () => {
    expect(groupEmotionsByFamily([])).toEqual([]);
    expect(groupEmotionsByFamily(null)).toEqual([]);
  });

  it('각 가족 그룹은 옅은 틀 색(tint)을 가진다', () => {
    const g = groupEmotionsByFamily([E('a', 'joy'), E('b', 'sad')]);
    expect(g[0].tint).toBe('#FFF8E1'); // joy
    expect(g[1].tint).toBe('#E3F2FD'); // sad
  });
});

describe('emotionGridDensityTier', () => {
  it('경계: ≤12 normal, 13~20 dense, ≥21 ultra', () => {
    expect(emotionGridDensityTier(9)).toBe('normal');
    expect(emotionGridDensityTier(12)).toBe('normal');
    expect(emotionGridDensityTier(13)).toBe('dense');
    expect(emotionGridDensityTier(20)).toBe('dense');
    expect(emotionGridDensityTier(21)).toBe('ultra');
    expect(emotionGridDensityTier(27)).toBe('ultra');
  });
});
