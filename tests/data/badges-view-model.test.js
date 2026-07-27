import { describe, it, expect } from 'vitest';
import { computeBadgesViewModel, getBadgeInfo, ALL_BADGE_TYPES, formatDateSimple } from '../../src/ui/badges-collection/badges-view-model.js';

describe('formatDateSimple', () => {
  it('returns empty string for falsy input', () => {
    expect(formatDateSimple(null)).toBe('');
    expect(formatDateSimple('')).toBe('');
  });

  it('returns YYYY-MM-DD for a valid date string', () => {
    expect(formatDateSimple('2026-06-24T10:00:00.000Z')).toBe('2026-06-24');
  });

  it('returns the original string for an invalid date', () => {
    expect(formatDateSimple('not-a-date')).toBe('not-a-date');
  });
});

describe('getBadgeInfo', () => {
  it('falls back to default Korean info when no translator is provided', () => {
    const info = getBadgeInfo('first-step', null);
    // 이름은 사용자 용어에 맞춰 '배지' → '카드'로 바뀌었고, 카탈로그 개편으로
    // xp/tier/category가 함께 실린다(표시 전용 필드라 저장 데이터에는 영향 없음).
    expect(info).toMatchObject({
      icon: '🔥', name: '첫 걸음 카드',
      description: '첫 감정 기록 완료!', hint: '감정을 한 번 기록하면 획득!',
    });
    expect(info.xp).toBeGreaterThan(0);
    expect(info.tier).toBe(1);
    expect(info.category).toBe('start');
  });

  it('uses the translator when it returns a badge object', () => {
    const t = (key) => (key === 'profile.badges.badgeList.first-step'
      ? { name: 'First Step', description: 'Done!', hint: 'Hint' }
      : null);
    const info = getBadgeInfo('first-step', t);
    expect(info).toMatchObject({ icon: '🔥', name: 'First Step', description: 'Done!', hint: 'Hint' });
    // 번역이 있어도 경험치는 카탈로그에서 온다.
    expect(info.xp).toBeGreaterThan(0);
  });
});

describe('computeBadgesViewModel', () => {
  it('returns the no-badges empty state when nothing earned', () => {
    const vm = computeBadgesViewModel({ userBadges: [] });
    expect(vm.earnedCount).toBe(0);
    expect(vm.totalCount).toBe(ALL_BADGE_TYPES.length);
    expect(vm.progressPercent).toBe(0);
    expect(vm.earnedBadges).toEqual([]);
    expect(vm.notEarnedBadges).toHaveLength(ALL_BADGE_TYPES.length);
    expect(vm.noBadgesTitle).toBe('아직 획득한 배지가 없어요!');
  });

  it('marks a badge earned today with isToday=true and "오늘" text', () => {
    const now = () => new Date('2026-06-24T15:00:00');
    const vm = computeBadgesViewModel({
      userBadges: [{ type: 'first-step', earned: '2026-06-24T09:00:00' }],
      now,
    });
    expect(vm.earnedCount).toBe(1);
    expect(vm.earnedBadges[0]).toMatchObject({ type: 'first-step', isToday: true, earnedText: '획득: 오늘' });
    expect(vm.notEarnedBadges.some((b) => b.type === 'first-step')).toBe(false);
  });

  it('marks a badge earned on a past day with isToday=false and a formatted date', () => {
    const now = () => new Date('2026-06-24T15:00:00');
    const vm = computeBadgesViewModel({
      userBadges: [{ type: 'first-step', earned: '2026-06-20T09:00:00' }],
      now,
    });
    expect(vm.earnedBadges[0]).toMatchObject({ type: 'first-step', isToday: false, earnedText: '획득: 2026-06-20' });
  });

  it('computes progressPercent from earned/total ratio', () => {
    const vm = computeBadgesViewModel({
      userBadges: [{ type: 'first-step', earned: '2026-06-20T09:00:00' }],
    });
    expect(vm.progressPercent).toBe(Math.round((1 / ALL_BADGE_TYPES.length) * 100));
    expect(vm.progressText).toBe(`1개 획득 / ${ALL_BADGE_TYPES.length}개 전체`);
  });

  it('routes labels through the translator when provided', () => {
    const t = (key, vars) => {
      const map = {
        'profile.badges.title': 'My Badges',
        'profile.badges.earned': 'Earned',
        'profile.badges.notEarned': 'Next goals',
        'profile.badges.progressText': `${vars?.earnedCount}/${vars?.totalCount}`,
      };
      return map[key];
    };
    const vm = computeBadgesViewModel({ userBadges: [], t });
    expect(vm.badgeTitle).toBe('My Badges');
    expect(vm.earnedLabel).toBe('Earned');
    expect(vm.notEarnedLabel).toBe('Next goals');
    expect(vm.progressText).toBe(`0/${ALL_BADGE_TYPES.length}`);
  });
});

// ── 공개 범위(audience) — 이 기능의 핵심 ────────────────────────────────────
// 학생 화면에 획득 조건이 보이면 카드를 얻으려고 같은 감정을 반복 기록하게 된다.
// 학생은 제목·경험치만, 교사는 설명·조건까지 본다.
describe('computeBadgesViewModel audience 게이팅', () => {
  const userBadges = [{ type: 'first-step', earned: '2026-03-02' }];

  it('기본값은 학생이며, 설명과 힌트를 모두 비운다', () => {
    const vm = computeBadgesViewModel({ userBadges });
    expect(vm.audience).toBe('student');
    expect(vm.showDetail).toBe(false);

    expect(vm.earnedBadges[0].description).toBe('');
    vm.notEarnedBadges.forEach((badge) => {
      expect(badge.description, `${badge.type} 설명이 학생에게 노출됨`).toBe('');
      expect(badge.hint, `${badge.type} 획득 조건이 학생에게 노출됨`).toBe('');
    });
  });

  it('학생에게도 카드 제목과 경험치는 보여준다', () => {
    const vm = computeBadgesViewModel({ userBadges });
    expect(vm.earnedBadges[0].name).toBeTruthy();
    expect(vm.earnedBadges[0].xp).toBeGreaterThan(0);
    vm.notEarnedBadges.forEach((badge) => {
      expect(badge.name).toBeTruthy();
      expect(badge.xp).toBeGreaterThan(0);
    });
  });

  it('교사에게는 설명과 획득 조건을 모두 보여준다', () => {
    const vm = computeBadgesViewModel({ userBadges, audience: 'teacher' });
    expect(vm.showDetail).toBe(true);
    expect(vm.earnedBadges[0].description).toBeTruthy();
    const withHint = vm.notEarnedBadges.filter((badge) => badge.hint);
    expect(withHint.length).toBeGreaterThan(0);
    withHint.forEach((badge) => expect(badge.description).toBeTruthy());
  });

  it('모은 경험치와 전체 경험치를 함께 계산한다', () => {
    const vm = computeBadgesViewModel({
      userBadges: [{ type: 'first-step', earned: '2026-03-02' }, { type: 'total-10-days', earned: '2026-03-12' }],
    });
    expect(vm.earnedXp).toBe(vm.earnedBadges.reduce((sum, b) => sum + b.xp, 0));
    expect(vm.totalAvailableXp).toBeGreaterThan(vm.earnedXp);
  });

  it('카탈로그 전체가 진행률 분모가 된다', () => {
    const vm = computeBadgesViewModel({ userBadges });
    expect(vm.totalCount).toBe(ALL_BADGE_TYPES.length);
    expect(vm.earnedCount + vm.notEarnedBadges.length).toBe(vm.totalCount);
  });
});
