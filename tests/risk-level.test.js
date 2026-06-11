import { describe, it, expect } from 'vitest';
import { getRiskLevelFromScore } from '../src/lib/risk-level.js';

describe('getRiskLevelFromScore', () => {
  it('maps scores to risk levels (현재 동작 고정)', () => {
    expect(getRiskLevelFromScore(10)).toBe('excellent');
    expect(getRiskLevelFromScore(9)).toBe('excellent');
    expect(getRiskLevelFromScore(8)).toBe('good');
    expect(getRiskLevelFromScore(7)).toBe('good');
    expect(getRiskLevelFromScore(6)).toBe('normal');
    expect(getRiskLevelFromScore(5)).toBe('normal');
    expect(getRiskLevelFromScore(4)).toBe('attention');
    expect(getRiskLevelFromScore(3)).toBe('attention');
    expect(getRiskLevelFromScore(2)).toBe('danger');
    expect(getRiskLevelFromScore(1)).toBe('danger');
  });
  it('범위 밖 점수는 normal로 폴백', () => {
    expect(getRiskLevelFromScore(0)).toBe('normal');
    expect(getRiskLevelFromScore(11)).toBe('normal');
  });
});
