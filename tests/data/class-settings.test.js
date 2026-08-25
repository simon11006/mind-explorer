import { describe, it, expect } from 'vitest';
import {
  classSettingsDocId,
  normalizeHiddenModules,
  resolveEmotionCurriculumMode,
  resolveEmotionCompassLock,
  resolveEmotionStartLevel,
  EMOTION_CURRICULUM_MODES,
  resolveEmotionLevel,
  visibleModuleIds,
} from '../../src/data/class-settings.js';

// 2026-08-26: legacy/준비/운영 3모드를 없애고 모든 학급을 순차 학습(ACTIVE)으로 통일했다.
describe('resolveEmotionCurriculumMode', () => {
  it('저장값과 무관하게 항상 순차 학습으로 본다', () => {
    expect(resolveEmotionCurriculumMode(null)).toBe(EMOTION_CURRICULUM_MODES.ACTIVE);
    expect(resolveEmotionCurriculumMode({ emotionCurriculumMode: EMOTION_CURRICULUM_MODES.PREPARING }))
      .toBe(EMOTION_CURRICULUM_MODES.ACTIVE);
    expect(resolveEmotionCurriculumMode({ emotionCurriculumMode: 'legacy' }))
      .toBe(EMOTION_CURRICULUM_MODES.ACTIVE);
  });
});

// 되돌릴 수 없던 준비 학습 '모드'를 교사가 언제든 끄고 켜는 스위치로 옮겼다.
describe('resolveEmotionCompassLock', () => {
  it('저장된 스위치 값을 그대로 쓴다', () => {
    expect(resolveEmotionCompassLock({ emotionLockCompassUntilLearned: true })).toBe(true);
    expect(resolveEmotionCompassLock({ emotionLockCompassUntilLearned: false })).toBe(false);
  });

  it('스위치 저장 전에는 예전 준비 학습 모드를 이어받는다', () => {
    expect(resolveEmotionCompassLock({ emotionCurriculumMode: EMOTION_CURRICULUM_MODES.PREPARING })).toBe(true);
    expect(resolveEmotionCompassLock({ emotionCurriculumMode: EMOTION_CURRICULUM_MODES.ACTIVE })).toBe(false);
    expect(resolveEmotionCompassLock(null)).toBe(false);
  });

  it('스위치 값이 있으면 예전 모드보다 우선한다', () => {
    expect(resolveEmotionCompassLock({
      emotionCurriculumMode: EMOTION_CURRICULUM_MODES.PREPARING,
      emotionLockCompassUntilLearned: false,
    })).toBe(false);
  });
});

// 5·6학년 기본 단계가 2라, 저장값이 없을 때 현재 단계를 시작 단계로 잡으면
// 1단계 기본 감정 10개를 반 전체가 영영 못 배우는 함정이 있었다(2026-08-26 수정).
describe('resolveEmotionStartLevel', () => {
  it('저장값이 없으면 현재 단계와 무관하게 1단계부터 배운다', () => {
    expect(resolveEmotionStartLevel(null, 2)).toBe(1);
    expect(resolveEmotionStartLevel({}, 6)).toBe(1);
  });

  it('저장값이 있으면 그대로 쓰고 최고 단계로 자른다', () => {
    expect(resolveEmotionStartLevel({ emotionStartLevel: 4 }, 6)).toBe(4);
    expect(resolveEmotionStartLevel({ emotionStartLevel: 99 }, 6)).toBe(8);
    expect(resolveEmotionStartLevel({ emotionStartLevel: 0 }, 6)).toBe(1);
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
