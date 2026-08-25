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
  saveClassEmotionCurriculum,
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
      // legacy 모드를 없앴다 — 모든 학급이 순차 학습(2026-08-26).
      curriculumMode: 'level-one-active',
      // 시작 단계 저장값이 없으면 1단계부터 배운다(예전엔 현재 단계로 잡아 1단계를 통째로 건너뛰었다).
      startLevel: 1,
      lockCompass: false,
    });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, CLASS_SETTINGS_COLLECTION, 'A초_3_2반');
  });

  it('감정 학습 설정(시작 단계 · 나침반 잠금)을 merge로 저장한다', async () => {
    const deps = fakeDeps();
    await saveClassEmotionCurriculum({
      school: 'A초', grade: 3, class: '2반', startLevel: 2, lockCompass: true, now: 'now',
    }, deps);
    expect(deps.setDoc).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        emotionCurriculumMode: 'level-one-active',
        emotionStartLevel: 2,
        emotionLockCompassUntilLearned: true,
        updatedAt: 'now',
      }),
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
      quests: null,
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

  it('오늘의 미션 구성을 읽고 저장한다', async () => {
    const deps = fakeDeps({
      studentHomeQuests: ['worry-friends', 'nope', 'worry-friends', 'emotion-today'],
    });

    await expect(fetchClassStudentHomeConfig(
      { school: 'A초', grade: 3, class: '2반' }, deps, ['sct'], ['emotion-today', 'worry-friends'],
    )).resolves.toEqual(expect.objectContaining({
      quests: ['worry-friends', 'emotion-today'],
    }));

    await saveClassStudentHomeConfig({
      school: 'A초', grade: 3, class: '2반',
      allowedModuleIds: ['sct'], allowedQuestIds: ['emotion-today', 'worry-friends'], now: 'now',
      links: [], items: [], quests: ['emotion-today'],
    }, deps);
    expect(deps.setDoc).toHaveBeenLastCalledWith(
      expect.any(Object),
      expect.objectContaining({ studentHomeQuests: ['emotion-today'] }),
      { merge: true },
    );
  });

  it('교사가 미션을 전부 빼면 빈 배열로 저장한다(미설정과 구분)', async () => {
    const deps = fakeDeps({});

    await saveClassStudentHomeConfig({
      school: 'A초', grade: 3, class: '2반',
      allowedModuleIds: ['sct'], allowedQuestIds: ['emotion-today'], now: 'now',
      links: [], items: [], quests: [],
    }, deps);
    expect(deps.setDoc).toHaveBeenLastCalledWith(
      expect.any(Object),
      expect.objectContaining({ studentHomeQuests: [] }),
      { merge: true },
    );
  });

  it('quests를 안 넘긴 호출은 저장된 미션 구성을 건드리지 않는다', async () => {
    const deps = fakeDeps({});

    await saveClassStudentHomeConfig({
      school: 'A초', grade: 3, class: '2반', allowedModuleIds: ['sct'], now: 'now',
      links: [], items: [],
    }, deps);
    expect(deps.setDoc.mock.calls.at(-1)[1]).not.toHaveProperty('studentHomeQuests');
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

  // 교사가 4단계부터 시작하면 1~3단계는 학습 대상이 아니다(2026-07-27).
  it('시작 단계를 언제든 바꿔 저장할 수 있다', async () => {
    const deps = fakeDeps();
    await saveClassEmotionCurriculum({
      school: 'A초', grade: 3, class: '2반', startLevel: 4, lockCompass: false, now: 'now',
    }, deps);
    const payload = deps.setDoc.mock.calls[0][1];
    expect(payload.emotionStartLevel).toBe(4);
    expect(payload.emotionLockCompassUntilLearned).toBe(false);
  });

  it('시작 단계를 안 주거나 범위를 벗어나면 1~최고 단계로 맞춘다', async () => {
    const deps = fakeDeps();
    await saveClassEmotionCurriculum({ school: 'A초', grade: 3, class: '2반', now: 'now' }, deps);
    expect(deps.setDoc.mock.calls[0][1].emotionStartLevel).toBe(1);

    await saveClassEmotionCurriculum(
      { school: 'A초', grade: 3, class: '2반', startLevel: 99, now: 'now' }, deps,
    );
    expect(deps.setDoc.mock.calls[1][1].emotionStartLevel).toBe(8);
  });

  it('예전 준비 학습 학급은 스위치 저장 전까지 잠금이 유지된다', async () => {
    const deps = fakeDeps({ emotionCurriculumMode: 'level-one-preparing' });
    const info = await fetchClassEmotionInfo({ school: 'A초', grade: 3, class: '2반' }, deps);
    expect(info.lockCompass).toBe(true);
  });

  it('저장된 시작 단계를 그대로 돌려준다', async () => {
    const deps = fakeDeps({ emotionLevel: 6, emotionStartLevel: 4 });
    const info = await fetchClassEmotionInfo({ school: 'A초', grade: 3, class: '2반' }, deps);
    expect(info.startLevel).toBe(4);
    expect(info.level).toBe(6);
  });
});