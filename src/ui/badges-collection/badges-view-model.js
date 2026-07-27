// 성장 카드 컬렉션 화면의 순수 계산 로직. student-dashboard.js의 loadBadgesCollection()이
// 갖고 있던 Firestore 조회 이후 계산(획득/미획득 분류, 진행률, 번역 텍스트 구성)을 옮긴 것이다.
//
// 2026-07-27: 카드 목록·아이콘·설명·경험치의 출처를 badge-catalog.js로 옮겼다. 이 파일에
// 있던 BADGE_ICON_MAP / DEFAULT_BADGE_INFO / ALL_BADGE_TYPES 하드코딩 3종은 카탈로그와
// 이중 관리되던 것이라 제거하고 재수출만 남긴다.
//
// audience로 공개 범위를 가른다.
//  - 'student': 카드 제목·아이콘·경험치만. description/hint는 빈 문자열로 비운다.
//    획득 조건이 학생에게 보이면 카드를 얻으려고 같은 감정을 반복 기록하는 일이 생겨
//    감정 기록 자체가 왜곡된다(2026-07-27 사용자 보고).
//  - 'teacher': 설명과 획득 조건까지 전부. 교사가 카드를 지도 자료로 쓸 수 있어야 한다.

import {
  BADGE_CATALOG, ALL_BADGE_TYPES, badgeCard, badgeXp,
} from '../../data/badge-catalog.js';

export { ALL_BADGE_TYPES, badgeXp };

/** 아이콘 조회 맵 — 기존 공개 API 호환을 위해 카탈로그에서 파생해 유지한다. */
export const BADGE_ICON_MAP = Object.fromEntries(
  BADGE_CATALOG.map((card) => [card.type, card.icon]),
);

/** 기본 카드 문안 — 기존 공개 API 호환을 위해 카탈로그에서 파생해 유지한다. */
export const DEFAULT_BADGE_INFO = Object.fromEntries(
  BADGE_CATALOG.map((card) => [
    card.type,
    { name: card.name, description: card.description, hint: card.hint },
  ]),
);

export function formatDateSimple(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return date.toISOString().split('T')[0];
}

export function getBadgeInfo(type, t) {
  const card = badgeCard(type);
  const fallbackIcon = card?.icon || '🏅';
  if (t && t('profile.badges.badgeList.' + type)) {
    const translated = t('profile.badges.badgeList.' + type);
    return {
      icon: fallbackIcon,
      name: translated.name || card?.name || type,
      description: translated.description || card?.description || '',
      hint: translated.hint || card?.hint || '',
      xp: badgeXp(type),
      tier: card?.tier ?? null,
      category: card?.category ?? null,
    };
  }
  return {
    icon: fallbackIcon,
    name: card?.name || type,
    description: card?.description || '',
    hint: card?.hint || '',
    xp: badgeXp(type),
    tier: card?.tier ?? null,
    category: card?.category ?? null,
  };
}

// userBadges: student_badges 문서의 badges 배열([{ type, earned }, ...]).
// t: 번역 함수(window.t와 동일한 시그니처) 또는 null.
// now: 테스트용 현재 시각 주입 포인트(기본값 new Date()).
export function computeBadgesViewModel({ userBadges = [], t = null, now = () => new Date(), audience = 'student' } = {}) {
  const showDetail = audience === 'teacher';
  const earnedBadgeTypes = new Set(userBadges.map((b) => b.type));
  const totalBadges = ALL_BADGE_TYPES.length;
  const earnedCount = userBadges.length;
  const progressPercent = Math.round((earnedCount / totalBadges) * 100);

  const badgeTitle = t ? t('profile.badges.title') : '🏅 나의 배지 컬렉션';
  const earnedLabel = t ? t('profile.badges.earned') : '획득한 배지';
  const notEarnedLabel = t ? t('profile.badges.notEarned') : '다음 목표';
  const progressText = t
    ? t('profile.badges.progressText', { earnedCount, totalCount: totalBadges })
    : `${earnedCount}개 획득 / ${totalBadges}개 전체`;
  const noBadgesTitle = t ? t('profile.badges.noBadges.title') : '아직 획득한 배지가 없어요!';
  const noBadgesSubtitle = t ? t('profile.badges.noBadges.subtitle') : '감정을 기록하면 첫 번째 배지를 받을 수 있어요.';
  const noBadgesButton = t ? t('profile.badges.noBadges.button') : '감정 기록하기';
  const newBadgeLabel = t ? t('profile.badges.newBadge') : 'NEW!';

  const today = now();
  today.setHours(0, 0, 0, 0);

  const earnedBadges = userBadges
    .map((badge) => {
      const badgeDetails = getBadgeInfo(badge.type, t);
      if (!badgeDetails) return null;

      const formattedDate = formatDateSimple(badge.earned);
      const badgeDate = new Date(badge.earned);
      badgeDate.setHours(0, 0, 0, 0);
      const isToday = today.getTime() === badgeDate.getTime();

      const todayText = t ? t('profile.badges.today') : '오늘';
      const earnedText = t
        ? t('profile.badges.earnedDate', { date: isToday ? todayText : formattedDate })
        : `획득: ${isToday ? todayText : formattedDate}`;

      return {
        type: badge.type,
        icon: badgeDetails.icon,
        name: badgeDetails.name,
        // 학생 화면에서는 카드가 무엇을 해서 얻은 것인지 적지 않는다(조건 역추적 방지).
        description: showDetail ? badgeDetails.description : '',
        xp: badgeDetails.xp,
        tier: badgeDetails.tier,
        category: badgeDetails.category,
        earnedText,
        isToday,
      };
    })
    .filter(Boolean);

  const notEarnedBadges = ALL_BADGE_TYPES
    .filter((type) => !earnedBadgeTypes.has(type))
    .map((type) => {
      const info = getBadgeInfo(type, t);
      return {
        type,
        icon: info.icon,
        name: info.name,
        // hint가 곧 획득 조건이라, 학생에게 노출되면 카드를 노린 반복 기록을 유도한다.
        description: showDetail ? info.description : '',
        hint: showDetail ? info.hint : '',
        xp: info.xp,
        tier: info.tier,
        category: info.category,
      };
    });

  const earnedXp = earnedBadges.reduce((sum, badge) => sum + (badge.xp || 0), 0);
  const totalAvailableXp = ALL_BADGE_TYPES.reduce((sum, type) => sum + badgeXp(type), 0);

  return {
    loading: false,
    audience,
    showDetail,
    earnedXp,
    totalAvailableXp,
    badgeTitle,
    progressText,
    progressPercent,
    earnedLabel,
    notEarnedLabel,
    earnedCount,
    totalCount: totalBadges,
    earnedBadges,
    notEarnedBadges,
    noBadgesTitle,
    noBadgesSubtitle,
    noBadgesButton,
    newBadgeLabel,
  };
}
