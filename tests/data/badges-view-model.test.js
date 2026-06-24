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
    expect(info).toEqual({ icon: '🔥', name: '첫 걸음 배지', description: '첫 감정 기록 완료!', hint: '감정을 한 번 기록하면 획득!' });
  });

  it('uses the translator when it returns a badge object', () => {
    const t = (key) => (key === 'profile.badges.badgeList.first-step'
      ? { name: 'First Step', description: 'Done!', hint: 'Hint' }
      : null);
    const info = getBadgeInfo('first-step', t);
    expect(info).toEqual({ icon: '🔥', name: 'First Step', description: 'Done!', hint: 'Hint' });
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
