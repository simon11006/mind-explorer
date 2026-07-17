import { describe, expect, it } from 'vitest';
import { materializeStudentHomeItems, STUDENT_HOME_MODULE_IDS } from '../../src/data/student-home-config.js';

describe('student home config', () => {
  it('materializes ordered modules and registered links', () => {
    const result = materializeStudentHomeItems({
      links: [{ id: 'science', title: '어린이과학관', url: 'https://example.com/', icon: 'science' }],
      items: [
        { type: 'link', linkId: 'science' },
        { type: 'module', moduleId: 'sct' },
      ],
    });
    expect(result.map((item) => item.type)).toEqual(['link', 'module']);
    expect(result[0]).toMatchObject({ title: '어린이과학관', url: 'https://example.com/', icon: 'science' });
    expect(result[1]).toMatchObject({ moduleId: 'sct' });
  });

  it('provides every app activity plus emotion learning', () => {
    expect(STUDENT_HOME_MODULE_IDS).toContain('emotion');
    expect(STUDENT_HOME_MODULE_IDS).toContain('relationship');
    expect(STUDENT_HOME_MODULE_IDS).toContain('emotion-learning');
  });
});
