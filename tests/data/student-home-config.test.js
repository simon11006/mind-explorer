import { describe, expect, it } from 'vitest';
import {
  getStudentHomeFaviconCandidates,
  materializeStudentHomeItems,
  STUDENT_HOME_MODULE_IDS,
} from '../../src/data/student-home-config.js';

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

  it('provides a direct favicon and a domain-based fallback for automatic icons', () => {
    expect(getStudentHomeFaviconCandidates('https://example.com/path')).toEqual([
      'https://example.com/favicon.ico',
      'https://www.google.com/s2/favicons?sz=128&domain_url=https%3A%2F%2Fexample.com',
    ]);
    expect(getStudentHomeFaviconCandidates('not-a-url')).toEqual([]);
  });

  it('materializes a teacher-uploaded site icon', () => {
    const customIcon = 'data:image/png;base64,aWNvbg==';
    const [result] = materializeStudentHomeItems({
      links: [{ id: 'class-site', title: '학급 사이트', url: 'https://example.com/', icon: 'custom', customIcon }],
      items: [{ type: 'link', linkId: 'class-site' }],
    });

    expect(result).toMatchObject({ icon: 'custom', customIcon });
  });
});
