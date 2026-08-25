import { describe, expect, it } from 'vitest';
import {
  getStudentHomeFaviconCandidates,
  filterStudentHomeItemsByProgress,
  LEARNING_COMPLETE_ONLY_MODULE_IDS,
  materializeStudentHomeItems,
  STUDENT_HOME_MODULE_IDS,
  STUDENT_HOME_SITE_ICONS,
} from '../../src/data/student-home-config.js';
import { normalizeStudentHomeSiteIcon } from '../../src/data/class-settings.js';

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

  it('provides sixteen basic site icon presets and preserves each selection', () => {
    const basicIcons = STUDENT_HOME_SITE_ICONS.filter(({ id }) => !['auto', 'custom'].includes(id));

    expect(basicIcons).toHaveLength(16);
    expect(basicIcons.map(({ id }) => id)).toEqual([
      'link', 'book', 'search', 'science', 'art', 'school', 'globe',
      'video', 'music', 'calculator', 'idea', 'nature', 'game', 'heart', 'language', 'sports',
    ]);
    expect(normalizeStudentHomeSiteIcon('video')).toBe('video');
    expect(normalizeStudentHomeSiteIcon('heart')).toBe('heart');
    expect(basicIcons.find(({ id }) => id === 'language')).toMatchObject({ className: 'bx bx-font-family' });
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

// 3단계 학급인데 3단계 학습을 못 끝낸 학생에게 복습을 띄우면 배운 적 없는 단어를
// "복습"하게 된다 — 교사는 활동에 넣어 두되 학생 화면에서만 가린다(2026-08-26 요청).
describe('filterStudentHomeItemsByProgress', () => {
  const items = [
    { key: 'module:sct', type: 'module', moduleId: 'sct', title: '생각 탐험수첩' },
    { key: 'module:emotion-review', type: 'module', moduleId: 'emotion-review', title: '감정 복습하기' },
    { key: 'link:site', type: 'link', title: '글쓰기 연구소' },
  ];

  it('학습을 다 마친 학생에게는 그대로 다 보여준다', () => {
    expect(filterStudentHomeItemsByProgress(items, { learningComplete: true })).toEqual(items);
  });

  it('배울 단계가 남은 학생에게는 감정 복습하기를 감춘다', () => {
    const shown = filterStudentHomeItemsByProgress(items, { learningComplete: false });
    expect(shown.map((item) => item.moduleId)).toEqual(['sct', undefined]);
    expect(shown.some((item) => item.moduleId === 'emotion-review')).toBe(false);
  });

  it('다른 활동과 참고 사이트는 학습 진도와 무관하게 남는다', () => {
    const shown = filterStudentHomeItemsByProgress(items, { learningComplete: false });
    expect(shown).toHaveLength(2);
    expect(shown.some((item) => item.type === 'link')).toBe(true);
  });

  it('기본값은 전부 보여주고 잘못된 입력은 빈 배열', () => {
    expect(filterStudentHomeItemsByProgress(items)).toEqual(items);
    expect(filterStudentHomeItemsByProgress(null, { learningComplete: false })).toEqual([]);
    expect(filterStudentHomeItemsByProgress(undefined)).toEqual([]);
  });

  it('가려지는 활동 목록에 감정 복습하기가 들어 있다', () => {
    expect(LEARNING_COMPLETE_ONLY_MODULE_IDS).toContain('emotion-review');
  });
});
