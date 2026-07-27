import { describe, it, expect } from 'vitest';
import {
  BADGE_CATALOG, ALL_BADGE_TYPES, BADGE_TIER_XP, BADGE_CATEGORIES,
  EMOTIONS_BY_FAMILY, BADGE_FAMILY_META, TOTAL_EMOTION_COUNT,
  SCHOOL_DAYS_PER_YEAR, SCHOOL_DAYS_PER_MONTH,
  badgeCard, badgeXp, totalBadgeXp,
} from '../../src/data/badge-catalog.js';
import { computeQualifiedBadgeTypes } from '../../src/data/badge-qualification.js';

// Firestore student_badges에 이미 저장된 type 문자열. 하나라도 사라지면 학생이 획득한
// 카드가 화면에서 사라지므로, 카탈로그를 개편할 때 이 목록은 반드시 유지해야 한다.
const LEGACY_25 = [
  'first-step', 'consecutive-3-days', 'consecutive-5-days', 'consecutive-10-days',
  'total-10-days', 'total-20-days', 'total-40-days', 'total-60-days', 'total-80-days',
  'total-100-days', 'total-150-days', 'emotion-diversity', 'emotion-explorer',
  'happy-master', 'calm-master', 'excited-expert', 'boredom-overcome', 'curiosity-finder',
  'rest-needed', 'sadness-understanding', 'anger-control', 'worry-release',
  'emotion-controller', 'mood-changer', 'monthly-completion',
];

const day = (index) => `2026-03-${String((index % 28) + 1).padStart(2, '0')}`;

describe('badge-catalog', () => {
  it('기존 25개 카드 id를 모두 보존한다(획득 기록 유실 방지)', () => {
    LEGACY_25.forEach((type) => {
      expect(ALL_BADGE_TYPES, `${type} 카드가 카탈로그에서 사라졌다`).toContain(type);
    });
  });

  it('카드가 25개보다 훨씬 많아졌고 id가 유일하다', () => {
    expect(BADGE_CATALOG.length).toBeGreaterThan(50);
    expect(new Set(ALL_BADGE_TYPES).size).toBe(ALL_BADGE_TYPES.length);
  });

  it('경험치는 난이도 10단계에 3~30xp로 3xp 간격 균등 배치된다', () => {
    expect(Object.values(BADGE_TIER_XP)).toEqual([3, 6, 9, 12, 15, 18, 21, 24, 27, 30]);
    const xps = BADGE_CATALOG.map((card) => card.xp);
    expect(Math.min(...xps)).toBe(3);
    expect(Math.max(...xps)).toBe(30);
  });

  it('모든 난이도 단계에 카드가 하나 이상 배치된다(골고루 분포)', () => {
    const tiers = new Set(BADGE_CATALOG.map((card) => card.tier));
    for (let tier = 1; tier <= 10; tier += 1) {
      expect(tiers, `난이도 ${tier}단계에 카드가 없다`).toContain(tier);
    }
  });

  it('모든 카드가 이름·아이콘·설명·경험치·분류를 갖춘다', () => {
    BADGE_CATALOG.forEach((card) => {
      expect(card.name, `${card.type} 이름 없음`).toBeTruthy();
      expect(card.icon, `${card.type} 아이콘 없음`).toBeTruthy();
      expect(card.description, `${card.type} 설명 없음`).toBeTruthy();
      expect(card.xp, `${card.type} 경험치 없음`).toBe(BADGE_TIER_XP[card.tier]);
      expect(BADGE_CATEGORIES.map((c) => c.id), `${card.type} 분류 불명`).toContain(card.category);
    });
  });

  it('외부 부여 카드를 뺀 모든 카드는 판정 규칙과 기준값을 갖는다', () => {
    BADGE_CATALOG.filter((card) => card.rule !== 'external').forEach((card) => {
      expect(card.rule, `${card.type} 규칙 없음`).toBeTruthy();
      expect(Number.isFinite(card.threshold), `${card.type} 기준값 없음`).toBe(true);
    });
  });

  it('가족 카드는 실제 감정 카탈로그 구성을 따른다', () => {
    BADGE_FAMILY_META.forEach(({ key, label }) => {
      const size = EMOTIONS_BY_FAMILY[key].length;
      expect(size).toBeGreaterThan(0);
      const complete = badgeCard(`family-${key}-complete`);
      expect(complete.threshold, `${label} 완성 카드 기준값이 가족 크기와 다르다`).toBe(size);
    });
    const total = BADGE_FAMILY_META.reduce((sum, { key }) => sum + EMOTIONS_BY_FAMILY[key].length, 0);
    expect(total).toBe(TOTAL_EMOTION_COUNT);
  });

  // 등교일이 180일이라 그보다 큰 기준값은 아무도 얻을 수 없는 죽은 카드가 된다
  // (2026-07-27: 200·250일 카드를 실제로 그렇게 만들었다가 제거함).
  it('누적 일수 카드는 한 해 등교일을 넘지 않는다', () => {
    const totalDayCards = BADGE_CATALOG.filter((card) => card.rule === 'totalDays');
    expect(totalDayCards.length).toBeGreaterThan(0);
    totalDayCards.forEach((card) => {
      expect(
        card.threshold,
        `${card.type}의 기준값 ${card.threshold}일이 등교일 ${SCHOOL_DAYS_PER_YEAR}일을 넘어 획득 불가`,
      ).toBeLessThanOrEqual(SCHOOL_DAYS_PER_YEAR);
    });
    // 등교일 전체를 채우는 최고 난도 카드가 실제로 존재해야 한다.
    expect(totalDayCards.some((card) => card.threshold === SCHOOL_DAYS_PER_YEAR)).toBe(true);
  });

  it('한 달 기록 카드는 월 등교일을 넘지 않는다', () => {
    BADGE_CATALOG.filter((card) => card.rule === 'maxMonthDays').forEach((card) => {
      expect(
        card.threshold,
        `${card.type}의 기준값 ${card.threshold}일이 월 등교일 ${SCHOOL_DAYS_PER_MONTH}일을 넘어 획득 불가`,
      ).toBeLessThanOrEqual(SCHOOL_DAYS_PER_MONTH);
    });
  });

  it('연속 기록 카드도 한 해 등교일 안에서 달성 가능하다', () => {
    BADGE_CATALOG.filter((card) => card.rule === 'consecutive').forEach((card) => {
      expect(card.threshold).toBeLessThanOrEqual(SCHOOL_DAYS_PER_YEAR);
    });
  });

  it('badgeXp는 카탈로그에 없는 옛 카드도 안전하게 처리한다', () => {
    expect(badgeXp('first-step')).toBe(BADGE_TIER_XP[1]);
    expect(badgeXp('존재하지-않는-카드')).toBe(BADGE_TIER_XP[1]);
    expect(badgeCard('존재하지-않는-카드')).toBeNull();
  });

  it('totalBadgeXp는 문자열 배열과 {type} 객체 배열을 모두 받는다', () => {
    const expected = badgeXp('first-step') + badgeXp('total-10-days');
    expect(totalBadgeXp(['first-step', 'total-10-days'])).toBe(expected);
    expect(totalBadgeXp([{ type: 'first-step' }, { type: 'total-10-days' }])).toBe(expected);
    expect(totalBadgeXp([])).toBe(0);
    expect(totalBadgeXp()).toBe(0);
  });
});

describe('computeQualifiedBadgeTypes', () => {
  it('기록이 없으면 아무 카드도 주지 않는다', () => {
    expect(computeQualifiedBadgeTypes({ emotions: [], consecutiveDays: 0 })).toEqual([]);
    expect(computeQualifiedBadgeTypes()).toEqual([]);
  });

  it('첫 기록 하나로는 첫 걸음 카드만 준다', () => {
    const result = computeQualifiedBadgeTypes({
      emotions: [{ emotion: '행복해', date: '2026-03-02', intensity: 3 }],
      consecutiveDays: 1,
    });
    expect(result).toEqual(['first-step']);
  });

  it('curiosity-finder는 카탈로그 감정명 궁금해로 부여된다(오타 회귀 방지)', () => {
    const emotions = Array.from({ length: 8 }, (_, i) => ({ emotion: '궁금해', date: day(i), intensity: 3 }));
    expect(computeQualifiedBadgeTypes({ emotions, consecutiveDays: 1 })).toContain('curiosity-finder');
  });

  // 이 기능의 핵심 목적 — 카드를 노린 반복 기록이 정직한 기록보다 이득이면 안 된다.
  it('같은 감정만 반복하면 골고루 기록하는 것보다 카드와 경험치가 적다', () => {
    const same = Array.from({ length: 20 }, (_, i) => ({ emotion: '행복해', date: day(i), intensity: 3 }));

    const familyKeys = BADGE_FAMILY_META.map(({ key }) => key);
    const varied = Array.from({ length: 20 }, (_, i) => {
      const key = familyKeys[i % familyKeys.length];
      const names = EMOTIONS_BY_FAMILY[key];
      return {
        emotion: names[Math.floor(i / familyKeys.length) % names.length],
        date: day(i),
        intensity: (i % 5) + 1,
      };
    });

    const sameCards = computeQualifiedBadgeTypes({ emotions: same, consecutiveDays: 3 });
    const variedCards = computeQualifiedBadgeTypes({ emotions: varied, consecutiveDays: 3 });

    expect(variedCards.length).toBeGreaterThan(sameCards.length);
    expect(totalBadgeXp(variedCards)).toBeGreaterThan(totalBadgeXp(sameCards));
    // 다양성·가족·강도 카드는 반복 기록으로는 얻을 수 없다.
    expect(variedCards).toContain('family-all-touched');
    expect(variedCards).toContain('intensity-all-levels');
    expect(sameCards).not.toContain('family-all-touched');
    expect(sameCards).not.toContain('intensity-all-levels');
  });

  it('가족 완성 카드는 그 가족 감정을 전부 기록해야 나온다', () => {
    const joy = EMOTIONS_BY_FAMILY.joy;
    const partial = joy.slice(0, 3).map((name, i) => ({ emotion: name, date: day(i), intensity: 3 }));
    const full = joy.map((name, i) => ({ emotion: name, date: day(i), intensity: 3 }));

    expect(computeQualifiedBadgeTypes({ emotions: partial, consecutiveDays: 1 })).toContain('family-joy-starter');
    expect(computeQualifiedBadgeTypes({ emotions: partial, consecutiveDays: 1 })).not.toContain('family-joy-complete');
    expect(computeQualifiedBadgeTypes({ emotions: full, consecutiveDays: 1 })).toContain('family-joy-complete');
  });

  it('연속 기록 카드는 consecutiveDays만 보고 판정한다', () => {
    const emotions = [{ emotion: '행복해', date: '2026-03-02', intensity: 3 }];
    const at3 = computeQualifiedBadgeTypes({ emotions, consecutiveDays: 3 });
    const at20 = computeQualifiedBadgeTypes({ emotions, consecutiveDays: 20 });
    expect(at3).toContain('consecutive-3-days');
    expect(at3).not.toContain('consecutive-20-days');
    expect(at20).toContain('consecutive-20-days');
  });

  it('한 달 기록 카드는 같은 달의 서로 다른 날짜 수로 판정한다', () => {
    const sameDayRepeated = Array.from({ length: 20 }, () => ({ emotion: '행복해', date: '2026-03-02', intensity: 3 }));
    const spread = Array.from({ length: 20 }, (_, i) => ({
      emotion: '행복해', date: `2026-03-${String(i + 1).padStart(2, '0')}`, intensity: 3,
    }));
    expect(computeQualifiedBadgeTypes({ emotions: sameDayRepeated, consecutiveDays: 1 })).not.toContain('month-15-days');
    expect(computeQualifiedBadgeTypes({ emotions: spread, consecutiveDays: 1 })).toContain('month-20-days');
  });

  it('외부 부여 카드(감정 조절사 등)는 여기서 주지 않는다', () => {
    const emotions = Array.from({ length: 300 }, (_, i) => ({ emotion: '행복해', date: day(i), intensity: 5 }));
    const result = computeQualifiedBadgeTypes({ emotions, consecutiveDays: 60 });
    ['emotion-controller', 'mood-changer', 'monthly-completion'].forEach((type) => {
      expect(result).not.toContain(type);
    });
  });
});
