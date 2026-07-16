import { describe, it, expect } from 'vitest';
import {
  classSettingsDocId,
  normalizeHiddenModules,
  resolveEmotionCurriculumMode,
  EMOTION_CURRICULUM_MODES,
  resolveEmotionLevel,
  visibleModuleIds,
} from '../../src/data/class-settings.js';

describe('resolveEmotionCurriculumMode', () => {
  it('기존 학급은 현재 운영을 유지하고 명시한 준비/시작 상태를 보존한다', () => {
    expect(resolveEmotionCurriculumMode(null)).toBe(EMOTION_CURRICULUM_MODES.LEGACY);
    expect(resolveEmotionCurriculumMode({ emotionCurriculumMode: EMOTION_CURRICULUM_MODES.PREPARING }))
      .toBe(EMOTION_CURRICULUM_MODES.PREPARING);
    expect(resolveEmotionCurriculumMode({ emotionCurriculumMode: EMOTION_CURRICULUM_MODES.ACTIVE }))
      .toBe(EMOTION_CURRICULUM_MODES.ACTIVE);
  });
});

describe('classSettingsDocId', () => {
  it('학교_학년_반 형식', () => {
    expect(classSettingsDocId('행복초', 4, 1)).toBe('행복초_4_1');
  });
  it('특수문자/공백 제거', () => {
    expect(classSettingsDocId('행복 초등학교', '4', '1')).toBe('행복초등학교_4_1');
  });
  it('null/undefined 안전', () => {
    expect(classSettingsDocId(undefined, null, 2)).toBe('__2');
  });
});

describe('resolveEmotionLevel', () => {
  it('설정값이 있으면 그 값', () => {
    expect(resolveEmotionLevel({ emotionLevel: 5 }, 3)).toBe(5);
    expect(resolveEmotionLevel({ emotionLevel: '7' }, 3)).toBe(7);
  });
  it('값이 없으면 학년 기본값(3·4→1, 5·6→2)', () => {
    expect(resolveEmotionLevel(null, 4)).toBe(1);
    expect(resolveEmotionLevel({}, 6)).toBe(2);
    expect(resolveEmotionLevel({ emotionLevel: null }, 5)).toBe(2);
  });
  it('8 초과는 8로 클램프', () => {
    expect(resolveEmotionLevel({ emotionLevel: 99 }, 3)).toBe(8);
  });
  it('잘못된 값은 학년 기본값', () => {
    expect(resolveEmotionLevel({ emotionLevel: 0 }, 5)).toBe(2);
    expect(resolveEmotionLevel({ emotionLevel: 'abc' }, 4)).toBe(1);
  });
});

describe('normalizeHiddenModules', () => {
  const allowed = ['emotion', 'sct', 'emotion-learning'];

  it('미설정/잘못된 값은 빈 배열', () => {
    expect(normalizeHiddenModules(null, allowed)).toEqual([]);
    expect(normalizeHiddenModules('emotion', allowed)).toEqual([]);
  });

  it('문자열 id만 허용하고 중복 제거', () => {
    expect(normalizeHiddenModules(['emotion', 'emotion', '', 3, 'sct'], allowed))
      .toEqual(['emotion', 'sct']);
  });

  it('allowedIds가 있으면 실제 모듈 id만 남긴다', () => {
    expect(normalizeHiddenModules(['emotion', 'unknown', 'emotion-learning'], allowed))
      .toEqual(['emotion', 'emotion-learning']);
  });
});

describe('visibleModuleIds', () => {
  it('숨김 모듈을 제외한 표시 목록을 유지한다', () => {
    const all = ['emotion', 'sct', 'emotion-learning'];
    expect(visibleModuleIds(all, ['sct'])).toEqual(['emotion', 'emotion-learning']);
  });

  it('숨김 목록이 없으면 전체 표시', () => {
    const all = ['emotion', 'sct'];
    expect(visibleModuleIds(all, null)).toEqual(all);
  });
});
