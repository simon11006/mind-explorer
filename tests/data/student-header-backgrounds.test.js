import { describe, expect, it } from 'vitest';
import {
  DEFAULT_STUDENT_HEADER_BACKGROUND,
  STUDENT_HEADER_BACKGROUNDS,
  resolveStudentHeaderBackground,
} from '../../src/data/student-header-backgrounds.js';

describe('student header backgrounds', () => {
  it('offers six distinct backgrounds including the original exploration map', () => {
    expect(STUDENT_HEADER_BACKGROUNDS).toHaveLength(6);
    expect(new Set(STUDENT_HEADER_BACKGROUNDS.map((item) => item.id)).size).toBe(6);
    expect(STUDENT_HEADER_BACKGROUNDS.map((item) => item.id)).toContain('map');
  });

  it('falls back to the garden background for unknown values', () => {
    expect(resolveStudentHeaderBackground('unknown').id).toBe(DEFAULT_STUDENT_HEADER_BACKGROUND);
  });
});
