import { describe, expect, it } from 'vitest';
import {
  getIntensityLabel,
  getIntensityViewState,
  normalizeIntensity,
} from '../../src/ui/emotion-flow/intensity-state.js';

describe('emotion intensity view state', () => {
  it('normalizes intensity values to the 1-5 range', () => {
    expect(normalizeIntensity('1')).toBe(1);
    expect(normalizeIntensity(5)).toBe(5);
    expect(normalizeIntensity('x')).toBe(3);
    expect(normalizeIntensity(9, 4)).toBe(4);
  });

  it('returns fallback labels and supports translator overrides', () => {
    expect(getIntensityLabel(4)).toBe('강함');
    expect(getIntensityLabel(2, (key) => `translated:${key}`)).toBe('translated:emotion.intensityLevels.2');
  });

  it('builds the shared state used by React and legacy DOM updates', () => {
    expect(getIntensityViewState(5)).toEqual({
      value: 5,
      label: '아주 강함',
      backgroundColor: '#ffcdd2',
      iconSizeEm: 3.5,
    });
  });
});
