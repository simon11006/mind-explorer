import { describe, it, expect } from 'vitest';
import {
  EMOTION_CATALOG,
  MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  getDefaultLevel,
} from '../../src/data/emotion-catalog.js';

const names = (arr) => arr.map((e) => e.name);

describe('EMOTION_CATALOG 구성', () => {
  it('총 27개', () => {
    expect(EMOTION_CATALOG).toHaveLength(27);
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
      // coreOf는 null이거나, 다른 "핵심"(coreOf=null)의 이름이어야 한다
      if (e.coreOf !== null) {
        expect(coreNames.has(e.coreOf)).toBe(true);
      }
    }
  });

  it('이름은 중복되지 않는다', () => {
    expect(new Set(names(EMOTION_CATALOG)).size).toBe(27);
  });
});

describe('emotionsForLevel — 단계별 누적 개수(9·12·14·16·18·21·24·27)', () => {
  const expected = { 1: 9, 2: 12, 3: 14, 4: 16, 5: 18, 6: 21, 7: 24, 8: 27 };
  for (const [lvl, count] of Object.entries(expected)) {
    it(`${lvl}단계 → ${count}개`, () => {
      expect(emotionsForLevel(Number(lvl))).toHaveLength(count);
    });
  }

  it('범위를 벗어난 입력은 1~8로 클램프', () => {
    expect(emotionsForLevel(0)).toHaveLength(9);
    expect(emotionsForLevel(-5)).toHaveLength(9);
    expect(emotionsForLevel(99)).toHaveLength(27);
    expect(emotionsForLevel(NaN)).toHaveLength(9);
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

  it('각 다음 단계 묶음은 누적 증가분과 일치(2,2,2,3,3,3개)', () => {
    expect(nextLevelEmotions(2)).toHaveLength(2);
    expect(nextLevelEmotions(3)).toHaveLength(2);
    expect(nextLevelEmotions(4)).toHaveLength(2);
    expect(nextLevelEmotions(5)).toHaveLength(3);
    expect(nextLevelEmotions(6)).toHaveLength(3);
    expect(nextLevelEmotions(7)).toHaveLength(3);
  });
});

describe('getDefaultLevel — 학년별 기본 단계', () => {
  it('3·4학년 → 1단계(9개), 5·6학년 → 2단계(12개)', () => {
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
