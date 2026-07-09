import { describe, it, expect } from 'vitest';
import {
  EMOTION_CATALOG,
  MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  getDefaultLevel,
  emotionCategoryOf,
  emotionNamesByCategory,
} from '../../src/data/emotion-catalog.js';

const names = (arr) => arr.map((e) => e.name);

describe('EMOTION_CATALOG 구성', () => {
  it('총 34개', () => {
    expect(EMOTION_CATALOG).toHaveLength(34);
  });

  it('핵심 12개가 그대로 존재(이름 불변 — 과거 기록 호환)', () => {
    const core = ['행복해','편안해','기대돼','뿌듯해','지루해','궁금해','피곤해','고민돼','슬퍼','화가 나','걱정돼','외로워'];
    for (const n of core) {
      expect(names(EMOTION_CATALOG)).toContain(n);
    }
  });

  it('모든 감정이 필수 필드와 유효한 값을 가진다', () => {
    const cats = new Set(['positive', 'neutral', 'negative']);
    const coreNames = new Set(EMOTION_CATALOG.filter((e) => e.coreOf === null).map((e) => e.name));
    for (const e of EMOTION_CATALOG) {
      expect(typeof e.name).toBe('string');
      expect(e.name.length).toBeGreaterThan(0);
      expect(typeof e.icon).toBe('string');
      expect(typeof e.color).toBe('string');
      expect(cats.has(e.category)).toBe(true);
      expect(e.unlockLevel).toBeGreaterThanOrEqual(1);
      expect(e.unlockLevel).toBeLessThanOrEqual(MAX_LEVEL);
      if (e.coreOf !== null) {
        expect(coreNames.has(e.coreOf)).toBe(true);
      }
    }
  });

  it('이름은 중복되지 않는다', () => {
    expect(new Set(names(EMOTION_CATALOG)).size).toBe(34);
  });
});

describe('가족 재설계 불변식', () => {
  const byName = Object.fromEntries(EMOTION_CATALOG.map((e) => [e.name, e]));
  const FAMS = ['joy', 'calm', 'sad', 'anger', 'worry', 'neutral'];

  it('모든 항목에 유효한 family 존재', () => {
    for (const e of EMOTION_CATALOG) expect(FAMS).toContain(e.family);
  });

  it('핵심 12개 name/category/coreOf(null) 보존', () => {
    const core = {
      '행복해':'positive','편안해':'positive','기대돼':'positive','지루해':'neutral',
      '궁금해':'neutral','피곤해':'neutral','슬퍼':'negative','화가 나':'negative',
      '걱정돼':'negative','뿌듯해':'positive','고민돼':'neutral','외로워':'negative',
    };
    for (const [n, c] of Object.entries(core)) {
      expect(byName[n], `${n} 누락`).toBeTruthy();
      expect(byName[n].category).toBe(c);
      expect(byName[n].coreOf == null).toBe(true);
    }
  });

  it('단계별 누적 개수 = 10/13/17/21/24/28/31/34', () => {
    expect([1,2,3,4,5,6,7,8].map((L) => emotionsForLevel(L).length))
      .toEqual([10,13,17,21,24,28,31,34]);
  });

  it('모든 단계에 6가족이 1개 이상 존재', () => {
    for (let L = 1; L <= MAX_LEVEL; L++) {
      const fams = new Set(emotionsForLevel(L).map((e) => e.family));
      for (const f of FAMS) expect(fams.has(f), `단계 ${L}에 ${f} 없음`).toBe(true);
    }
  });

  it('신규 7개 추가됨', () => {
    for (const n of ['만족해','포근해','평화로워','든든해','홀가분해','무서워','당황스러워']) {
      expect(byName[n], `${n} 없음`).toBeTruthy();
    }
  });
});

describe('emotionsForLevel — 단계별 누적 개수(10·13·17·21·24·28·31·34)', () => {
  const expected = { 1: 10, 2: 13, 3: 17, 4: 21, 5: 24, 6: 28, 7: 31, 8: 34 };
  for (const [lvl, count] of Object.entries(expected)) {
    it(`${lvl}단계 → ${count}개`, () => {
      expect(emotionsForLevel(Number(lvl))).toHaveLength(count);
    });
  }

  it('범위를 벗어난 입력은 1~8로 클램프', () => {
    expect(emotionsForLevel(0)).toHaveLength(10);
    expect(emotionsForLevel(-5)).toHaveLength(10);
    expect(emotionsForLevel(99)).toHaveLength(34);
    expect(emotionsForLevel(NaN)).toHaveLength(10);
  });

  it('누적 포함 관계: 낮은 단계는 높은 단계의 부분집합', () => {
    const l1 = new Set(names(emotionsForLevel(1)));
    const l8 = new Set(names(emotionsForLevel(8)));
    for (const n of l1) expect(l8.has(n)).toBe(true);
  });
});

describe('nextLevelEmotions — 다음 단계에서 새로 등장하는 감정', () => {
  it('1단계의 다음은 핵심 3개(뿌듯해·고민돼·외로워)', () => {
    expect(names(nextLevelEmotions(1)).sort()).toEqual(['고민돼', '뿌듯해', '외로워'].sort());
  });

  it('최고 단계(8)는 다음이 없음 → 빈 배열', () => {
    expect(nextLevelEmotions(8)).toEqual([]);
    expect(nextLevelEmotions(99)).toEqual([]);
  });

  it('각 다음 단계 묶음 개수(3,4,4,3,4,3,3)', () => {
    expect(nextLevelEmotions(1)).toHaveLength(3);
    expect(nextLevelEmotions(2)).toHaveLength(4);
    expect(nextLevelEmotions(3)).toHaveLength(4);
    expect(nextLevelEmotions(4)).toHaveLength(3);
    expect(nextLevelEmotions(5)).toHaveLength(4);
    expect(nextLevelEmotions(6)).toHaveLength(3);
    expect(nextLevelEmotions(7)).toHaveLength(3);
  });
});

describe('getDefaultLevel — 학년별 기본 단계', () => {
  it('3·4학년 → 1단계, 5·6학년 → 2단계', () => {
    expect(getDefaultLevel(3)).toBe(1);
    expect(getDefaultLevel(4)).toBe(1);
    expect(getDefaultLevel(5)).toBe(2);
    expect(getDefaultLevel(6)).toBe(2);
  });
  it('문자열 학년도 처리', () => {
    expect(getDefaultLevel('5')).toBe(2);
  });
  it('알 수 없는 학년 → 1단계(보수적)', () => {
    expect(getDefaultLevel(99)).toBe(1);
    expect(getDefaultLevel(undefined)).toBe(1);
  });
});

describe('emotionCategoryOf / emotionNamesByCategory', () => {
  it('카탈로그 category 반환, 미지정은 neutral', () => {
    expect(emotionCategoryOf('짜증나')).toBe('negative'); // 확장 감정도 정확
    expect(emotionCategoryOf('신나')).toBe('positive');
    expect(emotionCategoryOf('무서워')).toBe('negative'); // 신규
    expect(emotionCategoryOf('만족해')).toBe('positive'); // 신규
    expect(emotionCategoryOf('없는감정')).toBe('neutral');
  });
  it('카테고리별 이름 목록', () => {
    expect(emotionNamesByCategory('positive')).toContain('신나');
    expect(emotionNamesByCategory('negative')).toContain('짜증나');
    expect(emotionNamesByCategory('neutral')).toContain('지루해');
  });
});

describe('emotion images', () => {
  it('assigns a stable SVG image to every emotion', () => {
    for (const emotion of EMOTION_CATALOG) {
      expect(emotion.imageSlug).toMatch(/^[a-z-]+$/);
      expect(emotion.image).toBe(`/assets/emotions/${emotion.imageSlug}.svg`);
    }
  });

  it('uses one unique image per catalog emotion', () => {
    expect(new Set(EMOTION_CATALOG.map((emotion) => emotion.image)).size).toBe(34);
  });
});
