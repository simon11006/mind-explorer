import { describe, it, expect } from 'vitest';
import {
  EMOTION_CATALOG,
  MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  emotionsAtLevel,
  getDefaultLevel,
  emotionCategoryOf,
  emotionNamesByCategory,
  emotionFamilyOf,
  emotionIconOf,
} from '../../src/data/emotion-catalog.js';

const names = (arr) => arr.map((e) => e.name);
const FAMILIES = ['joy', 'calm', 'sad', 'anger', 'worry', 'neutral'];

describe('EMOTION_CATALOG 구성', () => {
  it('총 54개 감정을 제공한다', () => {
    expect(EMOTION_CATALOG).toHaveLength(54);
  });

  it('핵심 12개가 그대로 존재한다', () => {
    const core = ['행복해', '편안해', '기대돼', '뿌듯해', '지루해', '궁금해', '피곤해', '고민돼', '슬퍼', '화가 나', '걱정돼', '외로워'];
    for (const n of core) {
      expect(names(EMOTION_CATALOG)).toContain(n);
    }
  });

  it('모든 감정은 필수 필드와 유효한 값을 가진다', () => {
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
      expect(FAMILIES).toContain(e.family);
      if (e.coreOf !== null) {
        expect(coreNames.has(e.coreOf)).toBe(true);
      }
    }
  });

  it('이름은 중복되지 않는다', () => {
    expect(new Set(names(EMOTION_CATALOG)).size).toBe(54);
  });
});

describe('가족 재설계 분류', () => {
  const byName = Object.fromEntries(EMOTION_CATALOG.map((e) => [e.name, e]));

  it('각 감정 가족은 9개씩 구성된다', () => {
    const counts = Object.fromEntries(FAMILIES.map((family) => [family, 0]));
    for (const emotion of EMOTION_CATALOG) {
      counts[emotion.family] += 1;
    }
    expect(counts).toEqual({
      joy: 9,
      calm: 9,
      sad: 9,
      anger: 9,
      worry: 9,
      neutral: 9,
    });
  });

  it('핵심 12개 name/category/coreOf(null)를 보존한다', () => {
    const core = {
      행복해: 'positive',
      편안해: 'positive',
      기대돼: 'positive',
      지루해: 'neutral',
      궁금해: 'neutral',
      피곤해: 'neutral',
      슬퍼: 'negative',
      '화가 나': 'negative',
      걱정돼: 'negative',
      뿌듯해: 'positive',
      고민돼: 'neutral',
      외로워: 'negative',
    };

    for (const [n, c] of Object.entries(core)) {
      expect(byName[n], `${n} 누락`).toBeTruthy();
      expect(byName[n].category).toBe(c);
      expect(byName[n].coreOf == null).toBe(true);
    }
  });

  it('부끄러워는 걱정되고 무서운 마음 가족에 둔다', () => {
    expect(byName.부끄러워.family).toBe('worry');
  });

  it('신규 확장 감정 20개가 존재한다', () => {
    for (const n of [
      '기뻐',
      '차분해', '안정돼', '여유로워', '따뜻해',
      '눈물나', '그리워',
      '분해', '답답해', '불공평해', '약올라', '못마땅해', '질투나',
      '조마조마해', '떨려', '망설여져',
      '어색해', '집중돼', '놀라워', '심심해', '복잡해',
    ]) {
      expect(byName[n], `${n} 누락`).toBeTruthy();
    }
  });

  it('1·2단계는 재배치 전과 동일하게 유지된다(2026-07-11 단계별 균형 재배치)', () => {
    const level1 = ['행복해', '기대돼', '편안해', '만족해', '슬퍼', '화가 나', '걱정돼', '지루해', '궁금해', '피곤해'];
    const level2 = ['뿌듯해', '외로워', '고민돼', '신나', '짜증나', '포근해', '긴장돼'];
    for (const n of level1) expect(byName[n].unlockLevel, n).toBe(1);
    for (const n of level2) expect(byName[n].unlockLevel, n).toBe(2);
  });

  it('3~7단계는 가족마다 정확히 1개씩만 늘어난다(2026-07-11 단계별 균형 재배치)', () => {
    for (let lvl = 3; lvl <= 7; lvl++) {
      const counts = Object.fromEntries(FAMILIES.map((f) => [f, 0]));
      for (const e of EMOTION_CATALOG) if (e.unlockLevel === lvl) counts[e.family] += 1;
      expect(counts, `${lvl}단계`).toEqual({ joy: 1, calm: 1, sad: 1, anger: 1, worry: 1, neutral: 1 });
    }
  });

  it('joy·neutral은 7단계에서 9개로 완료되고, 8단계엔 새 joy·neutral이 없다', () => {
    for (const e of EMOTION_CATALOG) {
      if (e.family === 'joy' || e.family === 'neutral') expect(e.unlockLevel, e.name).toBeLessThanOrEqual(7);
    }
  });
});

describe('emotionsForLevel 단계별 누적 개수', () => {
  // 2026-07-11 단계별 균형 재배치: 1·2단계는 그대로, 3~7단계는 매 단계 +6(가족당 1개)
  // 씩 고르게 늘고, 8단계에 나머지(calm+1·sad+2·anger+2·worry+2=+7)가 몰려 마무리된다.
  const expected = { 1: 10, 2: 17, 3: 23, 4: 29, 5: 35, 6: 41, 7: 47, 8: 54 };

  for (const [lvl, count] of Object.entries(expected)) {
    it(`${lvl}단계 = ${count}개`, () => {
      expect(emotionsForLevel(Number(lvl))).toHaveLength(count);
    });
  }

  it('범위를 벗어난 입력은 1~8로 보정한다', () => {
    expect(emotionsForLevel(0)).toHaveLength(10);
    expect(emotionsForLevel(-5)).toHaveLength(10);
    expect(emotionsForLevel(99)).toHaveLength(54);
    expect(emotionsForLevel(NaN)).toHaveLength(10);
  });

  it('누적 포함 관계: 낮은 단계는 높은 단계의 부분집합이다', () => {
    const l1 = new Set(names(emotionsForLevel(1)));
    const l8 = new Set(names(emotionsForLevel(8)));
    for (const n of l1) expect(l8.has(n)).toBe(true);
  });

  it('학급 단계 밖이라도 학생이 배운 단어만 개인 목록에 추가한다', () => {
    const access = new Number(1);
    access.learnedEmotionNames = ['서운해'];
    const available = names(emotionsForLevel(access));
    expect(available).toContain('서운해');
    expect(available).not.toContain('불안해');
    expect(available).toHaveLength(emotionsForLevel(1).length + 1);
  });
});

describe('nextLevelEmotions 다음 단계에서 새로 등장하는 감정', () => {
  it('1단계의 다음은 7개 감정 묶음이다', () => {
    expect(names(nextLevelEmotions(1)).sort()).toEqual(
      ['고민돼', '긴장돼', '뿌듯해', '신나', '외로워', '짜증나', '포근해'].sort()
    );
  });

  it('최고 단계(8)의 다음은 없음', () => {
    expect(nextLevelEmotions(8)).toEqual([]);
    expect(nextLevelEmotions(99)).toEqual([]);
  });

  it('각 다음 단계 묶음 개수는 7,6,6,6,6,6,7이다(2026-07-11 단계별 균형 재배치)', () => {
    expect(nextLevelEmotions(1)).toHaveLength(7);
    expect(nextLevelEmotions(2)).toHaveLength(6);
    expect(nextLevelEmotions(3)).toHaveLength(6);
    expect(nextLevelEmotions(4)).toHaveLength(6);
    expect(nextLevelEmotions(5)).toHaveLength(6);
    expect(nextLevelEmotions(6)).toHaveLength(6);
    expect(nextLevelEmotions(7)).toHaveLength(7);
  });
});

describe('emotionsAtLevel 해당 단계 학습 묶음', () => {
  it('1단계 준비 학습은 기본 감정 10개를 반환한다', () => {
    expect(emotionsAtLevel(1)).toHaveLength(10);
    expect(names(emotionsAtLevel(1))).toContain('행복해');
  });

  it('2단계부터는 그 단계에서 새로 추가되는 감정만 반환한다', () => {
    expect(names(emotionsAtLevel(2)).sort()).toEqual(names(nextLevelEmotions(1)).sort());
  });
});

describe('getDefaultLevel 학년별 기본 단계', () => {
  it('3·4학년은 1단계, 5·6학년은 2단계', () => {
    expect(getDefaultLevel(3)).toBe(1);
    expect(getDefaultLevel(4)).toBe(1);
    expect(getDefaultLevel(5)).toBe(2);
    expect(getDefaultLevel(6)).toBe(2);
  });

  it('문자열 학년도 처리한다', () => {
    expect(getDefaultLevel('5')).toBe(2);
  });

  it('알 수 없는 학년은 보수적으로 1단계', () => {
    expect(getDefaultLevel(99)).toBe(1);
    expect(getDefaultLevel(undefined)).toBe(1);
  });
});

describe('emotionCategoryOf / emotionNamesByCategory', () => {
  it('카탈로그 category를 반환하고 미지정 감정은 neutral로 처리한다', () => {
    expect(emotionCategoryOf('짜증나')).toBe('negative');
    expect(emotionCategoryOf('신나')).toBe('positive');
    expect(emotionCategoryOf('무서워')).toBe('negative');
    expect(emotionCategoryOf('만족해')).toBe('positive');
    expect(emotionCategoryOf('없는감정')).toBe('neutral');
  });

  it('카테고리별 이름 목록을 반환한다', () => {
    expect(emotionNamesByCategory('positive')).toContain('신나');
    expect(emotionNamesByCategory('negative')).toContain('짜증나');
    expect(emotionNamesByCategory('neutral')).toContain('지루해');
  });
});

describe('emotion images', () => {
  it('모든 감정에 안정적인 SVG 이미지를 할당한다', () => {
    for (const emotion of EMOTION_CATALOG) {
      expect(emotion.imageSlug).toMatch(/^[a-z-]+$/);
      expect(emotion.image).toBe(`/assets/emotions/${emotion.imageSlug}.svg`);
    }
  });

  it('감정마다 고유 이미지를 사용한다', () => {
    expect(new Set(EMOTION_CATALOG.map((emotion) => emotion.image)).size).toBe(54);
  });
});

describe('emotionIconOf', () => {
  it('카탈로그 아이콘을 반환하고, 없는 감정은 😐 폴백한다', () => {
    expect(emotionIconOf('행복해')).toBe('😊');
    expect(emotionIconOf('따뜻해')).not.toBe('😐');
    expect(emotionIconOf('없는감정')).toBe('😐');
  });
});

describe('emotionFamilyOf', () => {
  it('알려진 감정의 가족을 반환한다', () => {
    expect(emotionFamilyOf('슬퍼')).toBe('sad');
    expect(emotionFamilyOf('행복해')).toBe('joy');
    expect(emotionFamilyOf('걱정돼')).toBe('worry');
  });

  it('카탈로그에 없는 감정은 neutral로 안전 폴백한다', () => {
    expect(emotionFamilyOf('없는감정')).toBe('neutral');
  });
});
