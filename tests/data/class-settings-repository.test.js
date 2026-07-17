import { describe, expect, it, vi } from 'vitest';
import {
  CLASS_SETTINGS_COLLECTION,
  fetchClassEmotionInfo,
  fetchClassEmotionLevel,
  fetchClassHiddenModules,
  fetchClassStudentHomeConfig,
  saveClassEmotionLevel,
  saveClassHiddenModules,
  saveClassStudentHomeConfig,
  saveEmotionLevelPrompted,
  saveClassEmotionCurriculumMode,
} from '../../src/data/class-settings-repository.js';

function fakeDeps(data = null) {
  return {
    db: { name: 'db' },
    doc: vi.fn((...args) => ({ kind: 'doc', args })),
    getDoc: vi.fn(async () => ({
      exists: () => data !== null,
      data: () => data,
    })),
    setDoc: vi.fn(async () => undefined),
  };
}

describe('class settings repository', () => {
  it('fetches resolved emotion level and prompt metadata', async () => {
    const deps = fakeDeps({ emotionLevel: 4, emotionLevelPromptedSemester: '2026-1' });

    await expect(fetchClassEmotionLevel({ school: 'A초', grade: 3, class: '2반' }, deps)).resolves.toBe(4);
    await expect(fetchClassEmotionInfo({ school: 'A초', grade: 3, class: '2반' }, deps)).resolves.toEqual({
      level: 4,
      promptedSemester: '2026-1',
      curriculumMode: 'legacy',
    });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, CLASS_SETTINGS_COLLECTION, 'A초_3_2반');
  });

  it('saves the initial emotion curriculum choice with merge semantics', async () => {
    const deps = fakeDeps();
    await saveClassEmotionCurriculumMode({
      school: 'A초', grade: 3, class: '2반', mode: 'level-one-preparing', now: 'now',
    }, deps);
    expect(deps.setDoc).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ emotionCurriculumMode: 'level-one-preparing', updatedAt: 'now' }),
      { merge: true },
    );
  });

  it('falls back to grade default when no settings document exists', async () => {
    const deps = fakeDeps(null);

    await expect(fetchClassEmotionLevel({ school: 'A초', grade: 6, class: '2반' }, deps)).resolves.toBe(2);
  });

  it('saves prompted semester with merge semantics', async () => {
    const deps = fakeDeps();

    await saveEmotionLevelPrompted({
      school: 'A초',
      grade: 3,
      class: '2반',
      semesterKey: '2026-1',
      now: 'now',
    }, deps);

    expect(deps.setDoc).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ emotionLevelPromptedSemester: '2026-1', updatedAt: 'now' }),
      { merge: true }
    );
  });

  it('normalizes hidden modules on read and write', async () => {
    const deps = fakeDeps({ hiddenModules: ['emotion', 'bad', 'emotion'] });

    await expect(fetchClassHiddenModules(
      { school: 'A초', grade: 3, class: '2반' },
      deps,
      ['emotion', 'sct']
    )).resolves.toEqual(['emotion']);

    await saveClassHiddenModules({
      school: 'A초',
      grade: 3,
      class: '2반',
      hiddenModules: ['emotion', 'bad', 'sct'],
      allowedIds: ['emotion', 'sct'],
      now: 'now',
    }, deps);

    expect(deps.setDoc).toHaveBeenLastCalledWith(
      expect.any(Object),
      expect.objectContaining({ hiddenModules: ['emotion', 'sct'] }),
      { merge: true }
    );
  });

  it('clamps saved emotion level', async () => {
    const deps = fakeDeps();

    await expect(saveClassEmotionLevel({
      school: 'A초',
      grade: 3,
      class: '2반',
      level: 99,
      now: 'now',
    }, deps)).resolves.toBe(8);

    expect(deps.setDoc).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ emotionLevel: 8 }),
      { merge: true }
    );
  });

  it('reads and saves a normalized student home layout', async () => {
    const deps = fakeDeps({
      studentHomeLinks: [{ id: 'science', title: '과학관', url: 'https://example.com/' }],
      studentHomeItems: [
        { type: 'module', moduleId: 'sct' },
        { type: 'link', linkId: 'science' },
        { type: 'module', moduleId: 'unknown' },
      ],
    });
    await expect(fetchClassStudentHomeConfig(
      { school: 'A초', grade: 3, class: '2반' }, deps, ['sct'],
    )).resolves.toEqual({
      links: [{ id: 'science', title: '과학관', url: 'https://example.com/' }],
      items: [{ type: 'module', moduleId: 'sct' }, { type: 'link', linkId: 'science' }],
    });

    await saveClassStudentHomeConfig({
      school: 'A초', grade: 3, class: '2반', allowedModuleIds: ['sct'], now: 'now',
      links: [{ id: 'science', title: ' 과학관 ', url: 'https://example.com/' }],
      items: [{ type: 'link', linkId: 'science' }, { type: 'module', moduleId: 'sct' }],
    }, deps);
    expect(deps.setDoc).toHaveBeenLastCalledWith(
      expect.any(Object),
      expect.objectContaining({
        studentHomeLinks: [{ id: 'science', title: '과학관', url: 'https://example.com/' }],
        studentHomeItems: [{ type: 'link', linkId: 'science' }, { type: 'module', moduleId: 'sct' }],
      }),
      { merge: true },
    );
  });

  it('preserves a supported student home site icon and drops an unknown icon', async () => {
    const deps = fakeDeps({
      studentHomeLinks: [
        { id: 'science', title: '과학관', url: 'https://example.com/', icon: 'science' },
        { id: 'unknown-icon', title: '검색', url: 'https://search.example.com/', icon: 'sparkle' },
      ],
      studentHomeItems: [],
    });

    const result = await fetchClassStudentHomeConfig(
      { school: 'A초', grade: 3, class: '2반' }, deps, [],
    );

    expect(result.links).toEqual([
      { id: 'science', title: '과학관', url: 'https://example.com/', icon: 'science' },
      { id: 'unknown-icon', title: '검색', url: 'https://search.example.com/' },
    ]);
  });

  it('preserves a valid uploaded site icon and replaces an invalid one with globe', async () => {
    const customIcon = 'data:image/png;base64,aWNvbg==';
    const deps = fakeDeps({
      studentHomeLinks: [
        { id: 'valid', title: '학급 사이트', url: 'https://example.com/', icon: 'custom', customIcon },
        { id: 'invalid', title: '다른 사이트', url: 'https://other.example.com/', icon: 'custom', customIcon: '<svg />' },
      ],
      studentHomeItems: [],
    });

    const result = await fetchClassStudentHomeConfig(
      { school: 'A초', grade: 3, class: '2반' }, deps, [],
    );

    expect(result.links).toEqual([
      { id: 'valid', title: '학급 사이트', url: 'https://example.com/', icon: 'custom', customIcon },
      { id: 'invalid', title: '다른 사이트', url: 'https://other.example.com/', icon: 'globe' },
    ]);
  });
});
