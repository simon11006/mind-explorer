import { describe, expect, it } from 'vitest';
import { buildStudentEmotionQuadrant } from '../../src/data/student-emotion-quadrant.js';

describe('buildStudentEmotionQuadrant', () => {
  it('places catalog emotions into the new comfort and energy quadrants', () => {
    const result = buildStudentEmotionQuadrant([
      { id: 'a', emotion: '기대돼', intensity: 5, date: '2026-07-01' },
      { id: 'b', emotion: '슬퍼', intensity: 2, date: '2026-07-02' },
    ]);
    expect(result.total).toBe(2);
    expect(result.counts.comfortableHigh).toBe(1);
    expect(result.counts.uncomfortableLow).toBe(1);
    expect(result.points[0]).toMatchObject({ emotion: '기대돼', intensity: 5, quadrant: 'comfortableHigh' });
  });

  it('ignores unknown legacy emotion names safely', () => {
    const result = buildStudentEmotionQuadrant([{ emotion: '알 수 없음', intensity: 3 }]);
    expect(result.total).toBe(0);
    expect(result.points).toEqual([]);
  });

  it('separates repeated emotions slightly so every record remains visible', () => {
    const result = buildStudentEmotionQuadrant([
      { id: 'a', emotion: '행복해', intensity: 3 },
      { id: 'b', emotion: '행복해', intensity: 3 },
    ]);
    expect(result.points[0].x).not.toBe(result.points[1].x);
  });
});
