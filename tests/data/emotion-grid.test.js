import { describe, it, expect } from 'vitest';
import { groupEmotionsByZone, emotionGridDensityTier } from '../../src/data/emotion-grid.js';

const E = (name, category, energy, valence) => ({ name, category, energy, valence });

describe('groupEmotionsByZone', () => {
  it('positive→neutral→negative 순서, 빈 구역 생략', () => {
    const list = [E('슬퍼', 'negative', -1, -2), E('행복해', 'positive', 1, 2)];
    const zones = groupEmotionsByZone(list);
    expect(zones.map((z) => z.zone)).toEqual(['positive', 'negative']); // neutral 없음 → 생략
    expect(zones[0].label).toContain('좋은');
    expect(zones[1].label).toContain('힘든');
  });

  it('구역 내부는 에너지 내림차순, 같으면 불쾌→유쾌', () => {
    const list = [
      E('a', 'positive', 1, 2),
      E('b', 'positive', 2, 0),
      E('c', 'positive', 1, -1),
    ];
    const zones = groupEmotionsByZone(list);
    expect(zones[0].emotions.map((e) => e.name)).toEqual(['b', 'c', 'a']);
  });

  it('category 없는/이상한 항목은 neutral로 안전 배치', () => {
    const list = [E('x', undefined, 0, 0), E('y', 'weird', 0, 0)];
    const zones = groupEmotionsByZone(list);
    expect(zones).toHaveLength(1);
    expect(zones[0].zone).toBe('neutral');
    expect(zones[0].emotions.map((e) => e.name).sort()).toEqual(['x', 'y']);
  });

  it('빈 입력은 빈 배열', () => {
    expect(groupEmotionsByZone([])).toEqual([]);
    expect(groupEmotionsByZone(null)).toEqual([]);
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
