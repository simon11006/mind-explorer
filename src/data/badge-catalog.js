/*
 * 성장 카드(배지) 단일 출처 — 카드 정의·난이도·경험치를 여기 한 곳에서만 관리한다.
 *
 * 왜 만들었나: 카드 정보가 badges-view-model.js(아이콘/이름/설명/힌트)와
 * badge-qualification.js(획득 조건)에 흩어져 있어, 카드를 추가할 때 두 곳을 따로 고쳐야 했고
 * 한쪽만 고치면 "조건은 있는데 이름이 없는 카드" 또는 그 반대가 생겼다. 이제 이 파일이
 * 카드 목록의 유일한 출처이고, 두 모듈이 이걸 읽는다.
 *
 * ⚠️ type 값은 절대 바꾸거나 삭제하지 마라. Firestore의 student_badges 문서에 학생이 이미
 * 획득한 카드가 이 문자열로 저장되어 있다. 이름·설명·아이콘·경험치는 바꿔도 되지만 type을
 * 바꾸면 학생이 획득한 카드가 사라진다. 아래 25개(#기존)가 그 대상이다.
 *
 * 공개 범위: description(무엇을 해낸 카드인지)과 hint(획득 조건)는 교사만 본다.
 * 학생 화면에는 name·icon·xp만 노출한다 — 조건이 보이면 카드를 얻으려고 같은 감정을
 * 반복 기록하는 일이 생겨서(2026-07-27 사용자 보고) 감정 기록의 진실성이 깨진다.
 * 근거와 구현: badges-view-model.js의 computeBadgesViewModel({ audience }) 참고.
 */

import { EMOTION_CATALOG } from './emotion-catalog.js';

/*
 * 난이도 10단계 × 경험치 3~30xp. 3xp 간격으로 균등 배치했다.
 * 난이도 기준은 "그 카드를 얻기까지 필요한 누적 활동량과 조건의 까다로움"이다.
 *   1~2: 며칠 안에 자연히 얻는다        6~7: 한 학기 꾸준히 해야 얻는다
 *   3~5: 몇 주 기록하면 얻는다          8~10: 1년 단위 목표 또는 전부 수집
 */
export const BADGE_TIER_XP = {
  1: 3, 2: 6, 3: 9, 4: 12, 5: 15,
  6: 18, 7: 21, 8: 24, 9: 27, 10: 30,
};

export const BADGE_CATEGORIES = [
  { id: 'start', label: '첫걸음', note: '앱을 처음 써보며 얻는 카드' },
  { id: 'total', label: '기록 누적', note: '기록한 날짜 수가 쌓이면 얻는 카드' },
  { id: 'streak', label: '연속 기록', note: '평일 연속으로 기록하면 얻는 카드' },
  { id: 'variety', label: '감정 어휘', note: '서로 다른 감정 단어를 많이 써야 얻는 카드' },
  { id: 'family', label: '감정 가족', note: '기쁨·편안·슬픔·분노·걱정·그 밖 6가족을 탐험하는 카드' },
  { id: 'repeat', label: '감정 친해지기', note: '특정 감정을 여러 번 기록하면 얻는 카드' },
  { id: 'intensity', label: '감정 강도', note: '감정의 세기를 다양하게 표현하면 얻는 카드' },
  { id: 'special', label: '특별 카드', note: '감정 변화나 한 달 완주 등 조건이 특별한 카드' },
];

// 감정 가족 메타 — 카드 이름·설명 생성과 획득 조건 계산이 같은 정의를 쓰게 한다.
export const BADGE_FAMILY_META = [
  { key: 'joy', label: '기쁨', icon: '😊', starterIcon: '🌱' },
  { key: 'calm', label: '편안', icon: '😌', starterIcon: '🍃' },
  { key: 'sad', label: '슬픔', icon: '😢', starterIcon: '💧' },
  { key: 'anger', label: '분노', icon: '😠', starterIcon: '🔥' },
  { key: 'worry', label: '걱정', icon: '😰', starterIcon: '🌫️' },
  { key: 'neutral', label: '그 밖의 감정', icon: '🤔', starterIcon: '🧩' },
];

/** 가족별 감정 이름 목록. 카탈로그가 늘어나면 자동으로 따라간다. */
export const EMOTIONS_BY_FAMILY = BADGE_FAMILY_META.reduce((acc, { key }) => {
  acc[key] = EMOTION_CATALOG.filter((emotion) => emotion.family === key).map((emotion) => emotion.name);
  return acc;
}, {});

export const TOTAL_EMOTION_COUNT = EMOTION_CATALOG.length;

/*
 * 학생이 1년간 실제로 등교하는 날 수의 상한. 감정 기록은 등교일에만 쌓이므로,
 * 누적 일수 카드의 기준값은 이 값을 넘으면 안 된다 — 넘으면 아무도 얻을 수 없는
 * "죽은 카드"가 되어 목록만 늘고 학생에게는 영원히 회색으로 남는다.
 * (2026-07-27 사용자 확인: 등교일이 180일이라 200·250일 카드를 제거했다.)
 *
 * 월 단위도 같은 이유로 상한이 있다. 쉬는 날을 빼면 한 달 등교일은 20~23일로 달마다
 * 다른데, 기준값은 가장 짧은 달(20일)에 맞춘다 — 22일로 잡으면 20일짜리 달에는 아무리
 * 개근해도 못 얻는 카드가 되기 때문이다. 그래서 20일 카드가 사실상 '그 달을 다 채웠다'는
 * 뜻이 된다(23일인 달에는 20일도 개근은 아니지만, 모든 달에서 달성 가능한 최대치다).
 */
export const SCHOOL_DAYS_PER_YEAR = 180;
export const SCHOOL_DAYS_PER_MONTH = 20;

// ── 카드 정의 ────────────────────────────────────────────────────────────────
// threshold/emotion/family 필드는 badge-qualification.js가 조건 계산에 그대로 쓴다.
// 조건을 코드가 아니라 데이터로 두면, 카드를 추가할 때 판정 로직을 건드리지 않아도 된다.

const STARTER_CARDS = [
  // #기존
  { type: 'first-step', icon: '🔥', name: '첫 걸음 카드', description: '첫 감정 기록 완료!', hint: '감정을 한 번 기록하면 획득!', tier: 1, category: 'start', rule: 'totalDays', threshold: 1 },
];

const TOTAL_DAY_CARDS = [
  // #기존 7개
  { type: 'total-10-days', icon: '🎯', name: '10일 달성 카드', description: '총 10일 기록 완료!', hint: '총 10일 기록하면 획득!', tier: 2, category: 'total', rule: 'totalDays', threshold: 10 },
  { type: 'total-20-days', icon: '📝', name: '20일 달성 카드', description: '총 20일 기록 완료!', hint: '총 20일 기록하면 획득!', tier: 3, category: 'total', rule: 'totalDays', threshold: 20 },
  { type: 'total-40-days', icon: '🌟', name: '40일 달성 카드', description: '총 40일 기록 완료!', hint: '총 40일 기록하면 획득!', tier: 4, category: 'total', rule: 'totalDays', threshold: 40 },
  { type: 'total-60-days', icon: '💎', name: '60일 달성 카드', description: '총 60일 기록 완료!', hint: '총 60일 기록하면 획득!', tier: 5, category: 'total', rule: 'totalDays', threshold: 60 },
  { type: 'total-80-days', icon: '👑', name: '80일 달성 카드', description: '총 80일 기록 완료!', hint: '총 80일 기록하면 획득!', tier: 6, category: 'total', rule: 'totalDays', threshold: 80 },
  { type: 'total-100-days', icon: '🏅', name: '100일 달성 카드', description: '총 100일 기록 완료!', hint: '총 100일 기록하면 획득!', tier: 7, category: 'total', rule: 'totalDays', threshold: 100 },
  // #신규 — 150일과 100일 사이가 너무 벌어져 중간 단계를 넣었다
  { type: 'total-120-days', icon: '🎖️', name: '120일 달성 카드', description: '총 120일 기록 완료!', hint: '총 120일 기록하면 획득!', tier: 8, category: 'total', rule: 'totalDays', threshold: 120 },
  { type: 'total-150-days', icon: '🌈', name: '150일 달성 카드', description: '총 150일 기록 완료!', hint: '총 150일 기록하면 획득!', tier: 9, category: 'total', rule: 'totalDays', threshold: 150 },
  // #신규 — 등교일 전체(SCHOOL_DAYS_PER_YEAR)를 채우는 최고 난도 카드.
  // 이보다 큰 기준값은 등교일을 넘어 아무도 얻을 수 없으므로 두지 않는다.
  { type: 'total-180-days', icon: '🏆', name: '개근 탐험가 카드', description: `등교일 ${SCHOOL_DAYS_PER_YEAR}일 전부 기록!`, hint: `총 ${SCHOOL_DAYS_PER_YEAR}일 기록하면 획득! (한 해 등교일 전체)`, tier: 10, category: 'total', rule: 'totalDays', threshold: SCHOOL_DAYS_PER_YEAR },
];

const STREAK_CARDS = [
  // #기존 3개
  { type: 'consecutive-3-days', icon: '⚡', name: '3일 연속 카드', description: '평일 3일 연속 기록!', hint: '평일 기준 3일 연속 기록하면 획득!', tier: 2, category: 'streak', rule: 'consecutive', threshold: 3 },
  { type: 'consecutive-5-days', icon: '🏆', name: '5일 연속 카드', description: '평일 5일 연속 기록!', hint: '평일 기준 5일 연속 기록하면 획득!', tier: 3, category: 'streak', rule: 'consecutive', threshold: 5 },
  { type: 'consecutive-10-days', icon: '🏃', name: '10일 연속 카드', description: '평일 10일 연속 기록!', hint: '평일 기준 10일 연속 기록하면 획득!', tier: 5, category: 'streak', rule: 'consecutive', threshold: 10 },
  // #신규
  { type: 'consecutive-15-days', icon: '🚀', name: '15일 연속 카드', description: '평일 15일 연속 기록!', hint: '평일 기준 15일 연속 기록하면 획득!', tier: 7, category: 'streak', rule: 'consecutive', threshold: 15 },
  { type: 'consecutive-20-days', icon: '☄️', name: '20일 연속 카드', description: '평일 20일 연속 기록!', hint: '평일 기준 20일 연속 기록하면 획득!', tier: 9, category: 'streak', rule: 'consecutive', threshold: 20 },
];

const VARIETY_CARDS = [
  // #기존 2개 — 원래 이름을 유지한다(학생이 이미 가진 카드)
  { type: 'emotion-explorer', icon: '🎨', name: '감정 탐험가 카드', description: '6가지 이상 감정 기록!', hint: '서로 다른 감정 6가지를 기록하면 획득!', tier: 2, category: 'variety', rule: 'uniqueEmotions', threshold: 6 },
  { type: 'emotion-diversity', icon: '🌈', name: '감정 다양성 카드', description: '9가지 감정 기록!', hint: '서로 다른 감정 9가지를 기록하면 획득!', tier: 3, category: 'variety', rule: 'uniqueEmotions', threshold: 9 },
  // #신규 — 감정 어휘가 54개로 늘어난 만큼 상위 목표를 추가했다
  { type: 'emotion-collector-15', icon: '🖌️', name: '감정 수집가 카드', description: '15가지 감정 기록!', hint: '서로 다른 감정 15가지를 기록하면 획득!', tier: 4, category: 'variety', rule: 'uniqueEmotions', threshold: 15 },
  { type: 'emotion-collector-25', icon: '🎭', name: '감정 이야기꾼 카드', description: '25가지 감정 기록!', hint: '서로 다른 감정 25가지를 기록하면 획득!', tier: 6, category: 'variety', rule: 'uniqueEmotions', threshold: 25 },
  { type: 'emotion-collector-35', icon: '📚', name: '감정 사전 카드', description: '35가지 감정 기록!', hint: '서로 다른 감정 35가지를 기록하면 획득!', tier: 8, category: 'variety', rule: 'uniqueEmotions', threshold: 35 },
  { type: 'emotion-collector-45', icon: '🧠', name: '감정 박사 카드', description: '45가지 감정 기록!', hint: '서로 다른 감정 45가지를 기록하면 획득!', tier: 9, category: 'variety', rule: 'uniqueEmotions', threshold: 45 },
  { type: 'emotion-collector-all', icon: '💫', name: '감정 마스터 카드', description: `감정 ${TOTAL_EMOTION_COUNT}가지 전부 기록!`, hint: `감정 나침반의 ${TOTAL_EMOTION_COUNT}가지를 모두 기록하면 획득!`, tier: 10, category: 'variety', rule: 'uniqueEmotions', threshold: TOTAL_EMOTION_COUNT },
];

// #신규 — 가족별 입문(3종)/완성(그 가족 전부). 특정 감정 하나를 반복하는 대신
// 여러 감정을 골고루 써야 얻게 해서, 카드를 노린 반복 기록의 이득을 줄인다.
const FAMILY_CARDS = BADGE_FAMILY_META.flatMap(({ key, label, icon, starterIcon }) => {
  const size = EMOTIONS_BY_FAMILY[key].length;
  return [
    {
      type: `family-${key}-starter`, icon: starterIcon,
      name: `${label} 입문 카드`,
      description: `${label} 가족 감정 3가지 기록!`,
      hint: `${label} 가족에 속한 감정 중 서로 다른 3가지를 기록하면 획득!`,
      tier: 3, category: 'family', rule: 'familyUnique', family: key, threshold: 3,
    },
    {
      type: `family-${key}-complete`, icon,
      name: `${label} 완성 카드`,
      description: `${label} 가족 감정 ${size}가지 전부 기록!`,
      hint: `${label} 가족에 속한 감정 ${size}가지를 모두 기록하면 획득!`,
      tier: 7, category: 'family', rule: 'familyUnique', family: key, threshold: size,
    },
  ];
});

// #신규 — 여섯 가족을 한 번씩은 다 써보게 하는 카드. 긍정만 기록하는 편향을 줄인다.
const FAMILY_BALANCE_CARDS = [
  { type: 'family-all-touched', icon: '🧭', name: '마음 나침반 카드', description: '6가지 감정 가족을 모두 한 번 이상 기록!', hint: '기쁨·편안·슬픔·분노·걱정·그 밖의 감정을 각각 한 번 이상 기록하면 획득!', tier: 4, category: 'family', rule: 'allFamiliesTouched', threshold: 1 },
  { type: 'family-all-balanced', icon: '⚖️', name: '마음 균형 카드', description: '6가지 감정 가족을 각각 3번 이상 기록!', hint: '여섯 가족을 각각 3번 이상 기록하면 획득!', tier: 8, category: 'family', rule: 'allFamiliesBalanced', threshold: 3 },
];

const REPEAT_CARDS = [
  // #기존 9개 — 감정 이름과 횟수를 그대로 유지한다
  { type: 'happy-master', icon: '😊', name: '행복 마스터 카드', description: '행복해를 15번 기록!', hint: '행복해 감정을 15번 기록하면 획득!', tier: 4, category: 'repeat', rule: 'emotionCount', emotion: '행복해', threshold: 15 },
  { type: 'calm-master', icon: '😌', name: '평온함의 달인 카드', description: '편안해를 10번 기록!', hint: '편안해 감정을 10번 기록하면 획득!', tier: 3, category: 'repeat', rule: 'emotionCount', emotion: '편안해', threshold: 10 },
  { type: 'excited-expert', icon: '😃', name: '기대감 전문가 카드', description: '기대돼를 10번 기록!', hint: '기대돼 감정을 10번 기록하면 획득!', tier: 3, category: 'repeat', rule: 'emotionCount', emotion: '기대돼', threshold: 10 },
  { type: 'boredom-overcome', icon: '😐', name: '지루함 극복 카드', description: '지루해를 5번 기록!', hint: '지루해 감정을 5번 기록하면 획득!', tier: 2, category: 'repeat', rule: 'emotionCount', emotion: '지루해', threshold: 5 },
  { type: 'curiosity-finder', icon: '🔎', name: '호기심 발견 카드', description: '궁금해를 8번 기록!', hint: '궁금해 감정을 8번 기록하면 획득!', tier: 3, category: 'repeat', rule: 'emotionCount', emotion: '궁금해', threshold: 8 },
  { type: 'rest-needed', icon: '😴', name: '휴식 필요 카드', description: '피곤해를 5번 기록!', hint: '피곤해 감정을 5번 기록하면 획득!', tier: 2, category: 'repeat', rule: 'emotionCount', emotion: '피곤해', threshold: 5 },
  { type: 'sadness-understanding', icon: '😢', name: '슬픔 이해하기 카드', description: '슬퍼를 5번 기록!', hint: '슬퍼 감정을 5번 기록하면 획득!', tier: 2, category: 'repeat', rule: 'emotionCount', emotion: '슬퍼', threshold: 5 },
  { type: 'anger-control', icon: '😠', name: '화 다스리기 카드', description: '화가 나를 5번 기록!', hint: '화가 나 감정을 5번 기록하면 획득!', tier: 2, category: 'repeat', rule: 'emotionCount', emotion: '화가 나', threshold: 5 },
  { type: 'worry-release', icon: '😰', name: '걱정 털어내기 카드', description: '걱정돼를 5번 기록!', hint: '걱정돼 감정을 5번 기록하면 획득!', tier: 2, category: 'repeat', rule: 'emotionCount', emotion: '걱정돼', threshold: 5 },
];

// #신규 — 가족 단위 누적. 개별 감정 반복보다 넓은 조건이라 특정 단어만 찍는 걸 덜 유도한다.
const FAMILY_REPEAT_CARDS = BADGE_FAMILY_META.map(({ key, label }) => ({
  type: `family-${key}-frequent`, icon: '🔁',
  name: `${label} 단골 카드`,
  description: `${label} 가족 감정을 통틀어 20번 기록!`,
  hint: `${label} 가족에 속한 감정을 합쳐 20번 기록하면 획득!`,
  tier: 6, category: 'repeat', rule: 'familyTotal', family: key, threshold: 20,
}));

const INTENSITY_CARDS = [
  // #신규 — 강도를 1~5로 다양하게 쓰면 감정 표현이 세밀해진다
  { type: 'intensity-all-levels', icon: '🎚️', name: '감정 조절판 카드', description: '감정 강도 1~5를 모두 사용!', hint: '감정 강도를 1부터 5까지 각각 한 번 이상 기록하면 획득!', tier: 5, category: 'intensity', rule: 'intensityAllLevels', threshold: 5 },
  { type: 'intensity-honest', icon: '📣', name: '솔직한 마음 카드', description: '강도 5의 감정을 5번 기록!', hint: '감정 강도를 5로 기록한 날이 5일 이상이면 획득!', tier: 4, category: 'intensity', rule: 'intensityHighCount', threshold: 5 },
];

const RHYTHM_CARDS = [
  // #신규 — 한 달 단위 꾸준함. 월 등교일이 20일 정도라(SCHOOL_DAYS_PER_MONTH)
  // 15일은 대부분 나온 달, 20일은 그 달을 다 채운 것이므로 난이도를 크게 벌렸다.
  { type: 'month-15-days', icon: '📅', name: '한 달 꾸준 카드', description: '한 달에 15일 이상 기록!', hint: '같은 달에 15일 이상 기록하면 획득! (쉬는 날을 뺀 그 달의 대부분)', tier: 5, category: 'total', rule: 'maxMonthDays', threshold: 15 },
  { type: 'month-20-days', icon: '🗓️', name: '한 달 개근 카드', description: `한 달에 ${SCHOOL_DAYS_PER_MONTH}일 기록!`, hint: `같은 달에 ${SCHOOL_DAYS_PER_MONTH}일 기록하면 획득! (쉬는 날을 뺀 한 달을 다 채운 수준)`, tier: 8, category: 'total', rule: 'maxMonthDays', threshold: SCHOOL_DAYS_PER_MONTH },
];

const SPECIAL_CARDS = [
  // #기존 3개 — 획득 조건이 감정 목록만으로 계산되지 않아 student-dashboard-classic.js가
  // 별도로 부여한다. 카탈로그에는 이름·경험치를 위해 남겨둔다.
  { type: 'emotion-controller', icon: '💪', name: '감정 조절사 카드', description: '부정→긍정 감정 변화!', hint: '부정적 감정을 기록한 뒤 긍정적 감정을 기록하면 획득!', tier: 4, category: 'special', rule: 'external' },
  { type: 'mood-changer', icon: '🌅', name: '기분 전환 카드', description: '같은 날 감정 변화!', hint: '같은 날 감정을 긍정적으로 바꿔 기록하면 획득!', tier: 4, category: 'special', rule: 'external' },
  { type: 'monthly-completion', icon: '🌟', name: '한 달 완성 카드', description: '한 달 모든 평일 기록!', hint: '한 달 동안 모든 평일에 기록하면 획득!', tier: 9, category: 'special', rule: 'external' },
];

export const BADGE_CATALOG = [
  ...STARTER_CARDS,
  ...TOTAL_DAY_CARDS,
  ...RHYTHM_CARDS,
  ...STREAK_CARDS,
  ...VARIETY_CARDS,
  ...FAMILY_CARDS,
  ...FAMILY_BALANCE_CARDS,
  ...REPEAT_CARDS,
  ...FAMILY_REPEAT_CARDS,
  ...INTENSITY_CARDS,
  ...SPECIAL_CARDS,
].map((card) => ({ ...card, xp: BADGE_TIER_XP[card.tier] }));

export const ALL_BADGE_TYPES = BADGE_CATALOG.map((card) => card.type);

const BY_TYPE = new Map(BADGE_CATALOG.map((card) => [card.type, card]));

/** 카탈로그에 없는 type(옛 데이터)도 안전하게 다루기 위해 항상 객체를 돌려준다. */
export function badgeCard(type) {
  return BY_TYPE.get(type) || null;
}

/** 카드 1개의 경험치. 카탈로그에 없는 옛 카드는 최저 난이도로 처리한다. */
export function badgeXp(type) {
  return BY_TYPE.get(type)?.xp ?? BADGE_TIER_XP[1];
}

/** 획득한 카드 목록의 경험치 합계. student-xp.js가 쓴다. */
export function totalBadgeXp(badges = []) {
  return badges.reduce((sum, badge) => {
    const type = typeof badge === 'string' ? badge : badge?.type;
    return sum + (type ? badgeXp(type) : 0);
  }, 0);
}
