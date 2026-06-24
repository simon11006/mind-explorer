// 배지 컬렉션 화면의 순수 계산 로직. student-dashboard.js의 loadBadgesCollection()이
// 갖고 있던 Firestore 조회 이후 계산(획득/미획득 분류, 진행률, 번역 텍스트 구성)을 그대로 옮긴 것이다.
// 동작 보존: 입력(userBadges, t, now)이 같으면 기존 코드와 동일한 view-model을 반환한다.

export const BADGE_ICON_MAP = {
  'first-step': '🔥', 'consecutive-3-days': '⚡', 'consecutive-5-days': '🏆', 'consecutive-10-days': '🏃',
  'total-10-days': '🎯', 'total-20-days': '📝', 'total-40-days': '🌟', 'total-60-days': '💎',
  'total-80-days': '👑', 'total-100-days': '🏅', 'total-150-days': '🌈', 'emotion-diversity': '🌈',
  'emotion-explorer': '🎨', 'happy-master': '😊', 'calm-master': '😌', 'excited-expert': '😃',
  'boredom-overcome': '😐', 'curiosity-finder': '😨', 'rest-needed': '😤', 'sadness-understanding': '😢',
  'anger-control': '😠', 'worry-release': '😰', 'emotion-controller': '💪', 'mood-changer': '🌅',
  'monthly-completion': '🌟',
};

export const DEFAULT_BADGE_INFO = {
  'first-step': { name: '첫 걸음 배지', description: '첫 감정 기록 완료!', hint: '감정을 한 번 기록하면 획득!' },
  'consecutive-3-days': { name: '3일 연속 배지', description: '평일 3일 연속 기록!', hint: '평일 기준 3일 연속 기록하면 획득!' },
  'consecutive-5-days': { name: '5일 연속 배지', description: '평일 5일 연속 기록!', hint: '평일 기준 5일 연속 기록하면 획득!' },
  'consecutive-10-days': { name: '10일 연속 배지', description: '평일 10일 연속 기록!', hint: '평일 기준 10일 연속 기록하면 획득!' },
  'total-10-days': { name: '10일 달성 배지', description: '총 10일 기록 완료!', hint: '총 10일 기록하면 획득!' },
  'total-20-days': { name: '20일 달성 배지', description: '총 20일 기록 완료!', hint: '총 20일 기록하면 획득!' },
  'total-40-days': { name: '40일 달성 배지', description: '총 40일 기록 완료!', hint: '총 40일 기록하면 획득!' },
  'total-60-days': { name: '60일 달성 배지', description: '총 60일 기록 완료!', hint: '총 60일 기록하면 획득!' },
  'total-80-days': { name: '80일 달성 배지', description: '총 80일 기록 완료!', hint: '총 80일 기록하면 획득!' },
  'total-100-days': { name: '100일 달성 배지', description: '총 100일 기록 완료!', hint: '총 100일 기록하면 획득!' },
  'total-150-days': { name: '150일 달성 배지', description: '총 150일 기록 완료!', hint: '총 150일 기록하면 획득!' },
  'emotion-diversity': { name: '감정 다양성 배지', description: '9가지 감정 모두 기록!', hint: '9가지 감정을 모두 기록하면 획득!' },
  'emotion-explorer': { name: '감정 탐험가 배지', description: '6가지 이상 감정 기록!', hint: '6가지 이상 감정을 기록하면 획득!' },
  'happy-master': { name: '행복 마스터 배지', description: '행복해를 15번 기록!', hint: '행복해 감정을 15번 기록하면 획득!' },
  'calm-master': { name: '평온함의 달인 배지', description: '편안해를 10번 기록!', hint: '편안해 감정을 10번 기록하면 획득!' },
  'excited-expert': { name: '기대감 전문가 배지', description: '기대돼를 10번 기록!', hint: '기대돼 감정을 10번 기록하면 획득!' },
  'boredom-overcome': { name: '지루함 극복 배지', description: '지루해를 5번 기록!', hint: '지루해 감정을 5번 기록하면 획득!' },
  'curiosity-finder': { name: '호기심 발견 배지', description: '궁금해를 8번 기록!', hint: '궁금해 감정을 8번 기록하면 획득!' },
  'rest-needed': { name: '휴식 필요 배지', description: '피곤해를 5번 기록!', hint: '피곤해 감정을 5번 기록하면 획득!' },
  'sadness-understanding': { name: '슬픔 이해하기 배지', description: '슬퍼를 5번 기록!', hint: '슬퍼 감정을 5번 기록하면 획득!' },
  'anger-control': { name: '화 다스리기 배지', description: '화가 나를 5번 기록!', hint: '화가 나 감정을 5번 기록하면 획득!' },
  'worry-release': { name: '걱정 털어내기 배지', description: '걱정돼를 5번 기록!', hint: '걱정돼 감정을 5번 기록하면 획득!' },
  'emotion-controller': { name: '감정 조절사 배지', description: '부정→긍정 감정 변화!', hint: '부정적 감정 후 긍정적 감정을 기록하면 획득!' },
  'mood-changer': { name: '기분 전환 배지', description: '같은 날 감정 변화!', hint: '같은 날 감정을 긍정적으로 바꿔 기록하면 획득!' },
  'monthly-completion': { name: '한 달 완성 배지', description: '한 달 모든 평일 기록!', hint: '한 달 동안 모든 평일에 기록하면 획득!' },
};

export const ALL_BADGE_TYPES = [
  'first-step', 'consecutive-3-days', 'consecutive-5-days', 'consecutive-10-days',
  'total-10-days', 'total-20-days', 'total-40-days', 'total-60-days', 'total-80-days',
  'total-100-days', 'total-150-days', 'emotion-diversity', 'emotion-explorer',
  'happy-master', 'calm-master', 'excited-expert', 'boredom-overcome', 'curiosity-finder',
  'rest-needed', 'sadness-understanding', 'anger-control', 'worry-release',
  'emotion-controller', 'mood-changer', 'monthly-completion',
];

export function formatDateSimple(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return date.toISOString().split('T')[0];
}

export function getBadgeInfo(type, t) {
  if (t && t('profile.badges.badgeList.' + type)) {
    const translatedBadge = t('profile.badges.badgeList.' + type);
    return {
      icon: BADGE_ICON_MAP[type] || '🏅',
      name: translatedBadge.name || DEFAULT_BADGE_INFO[type]?.name || type,
      description: translatedBadge.description || DEFAULT_BADGE_INFO[type]?.description || '',
      hint: translatedBadge.hint || DEFAULT_BADGE_INFO[type]?.hint || '',
    };
  }
  return {
    icon: BADGE_ICON_MAP[type] || '🏅',
    ...DEFAULT_BADGE_INFO[type],
  };
}

// userBadges: student_badges 문서의 badges 배열([{ type, earned }, ...]).
// t: 번역 함수(window.t와 동일한 시그니처) 또는 null.
// now: 테스트용 현재 시각 주입 포인트(기본값 new Date()).
export function computeBadgesViewModel({ userBadges = [], t = null, now = () => new Date() } = {}) {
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
        description: badgeDetails.description,
        earnedText,
        isToday,
      };
    })
    .filter(Boolean);

  const notEarnedBadges = ALL_BADGE_TYPES
    .filter((type) => !earnedBadgeTypes.has(type))
    .map((type) => {
      const info = getBadgeInfo(type, t);
      return { type, icon: info.icon, name: info.name, description: info.description, hint: info.hint };
    });

  return {
    loading: false,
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
