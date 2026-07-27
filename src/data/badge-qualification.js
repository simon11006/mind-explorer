// 성장 카드(배지) 자격 판정 순수 함수. student-dashboard.js의 checkAllBadges()가 갖고 있던
// "어떤 카드를 부여 대상으로 체크할지" 목록 계산 로직을 옮긴 것이다. Firestore 쓰기
// (updateStudentBadges 호출)는 호출부가 그대로 소유한다 — 여기는 순수 계산만 한다.
//
// 2026-07-27 개편: 조건을 if문으로 하드코딩하는 대신 badge-catalog.js의 rule/threshold를
// 읽어 평가한다. 카드를 추가할 때 카탈로그에 한 줄만 넣으면 판정까지 자동으로 따라오므로
// "이름은 있는데 영원히 안 주는 카드"가 생기지 않는다.
// student-dashboard-classic.js는 축소 전용 파일이라 손대지 않는데, 그 파일이 이 함수의
// 반환값을 그대로 부여하기 때문에 여기만 고치면 신규 카드가 실제로 지급된다.
//
// 버그 수정(2026-06-24): emotionCounts 키가 '긍금해'(오타)로 돼 있어 curiosity-finder 카드가
// 실제 카탈로그 감정명 '궁금해'(src/data/emotion-catalog.js)로는 한 번도 부여되지 않았다.
// 카탈로그의 emotion 필드가 '궁금해'이므로 이제 정상 부여된다.

import { BADGE_CATALOG, EMOTIONS_BY_FAMILY, BADGE_FAMILY_META } from './badge-catalog.js';

const FAMILY_KEYS = BADGE_FAMILY_META.map(({ key }) => key);

/** 감정 이름 → 가족 키. 매 호출마다 다시 만들지 않도록 모듈 로드 시 한 번만 만든다. */
const FAMILY_OF_EMOTION = new Map(
  FAMILY_KEYS.flatMap((key) => EMOTIONS_BY_FAMILY[key].map((name) => [name, key])),
);

function monthOf(value) {
  // emotions.date는 'YYYY-MM-DD' 문자열이다(collections.js 주석 참고).
  const matched = String(value ?? '').match(/^(\d{4})-(\d{2})/);
  return matched ? `${matched[1]}-${matched[2]}` : null;
}

/** 감정 기록에서 판정에 필요한 집계를 한 번만 계산한다. */
function summarize(emotions) {
  const emotionCounts = new Map();
  const familyCounts = new Map();
  const familyUnique = new Map();
  const intensities = new Set();
  const monthDays = new Map();
  let highIntensityCount = 0;

  FAMILY_KEYS.forEach((key) => {
    familyCounts.set(key, 0);
    familyUnique.set(key, new Set());
  });

  emotions.forEach((record) => {
    const name = record?.emotion;
    if (name) {
      emotionCounts.set(name, (emotionCounts.get(name) || 0) + 1);
      const family = FAMILY_OF_EMOTION.get(name);
      if (family) {
        familyCounts.set(family, familyCounts.get(family) + 1);
        familyUnique.get(family).add(name);
      }
    }

    const intensity = Number(record?.intensity);
    if (Number.isFinite(intensity) && intensity > 0) {
      intensities.add(intensity);
      if (intensity >= 5) highIntensityCount += 1;
    }

    const month = monthOf(record?.date);
    if (month) {
      if (!monthDays.has(month)) monthDays.set(month, new Set());
      monthDays.get(month).add(String(record.date));
    }
  });

  const maxMonthDays = monthDays.size
    ? Math.max(...[...monthDays.values()].map((days) => days.size))
    : 0;

  return {
    totalDays: emotions.length,
    uniqueEmotions: emotionCounts.size,
    emotionCounts,
    familyCounts,
    familyUnique,
    intensityLevels: intensities.size,
    highIntensityCount,
    maxMonthDays,
  };
}

function meetsRule(card, stats, consecutiveDays) {
  const need = card.threshold;
  switch (card.rule) {
    case 'totalDays':
      return stats.totalDays >= need;
    case 'consecutive':
      return consecutiveDays >= need;
    case 'uniqueEmotions':
      return stats.uniqueEmotions >= need;
    case 'emotionCount':
      return (stats.emotionCounts.get(card.emotion) || 0) >= need;
    case 'familyUnique':
      return (stats.familyUnique.get(card.family)?.size || 0) >= need;
    case 'familyTotal':
      return (stats.familyCounts.get(card.family) || 0) >= need;
    case 'allFamiliesTouched':
    case 'allFamiliesBalanced':
      return FAMILY_KEYS.every((key) => (stats.familyCounts.get(key) || 0) >= need);
    case 'intensityAllLevels':
      return stats.intensityLevels >= need;
    case 'intensityHighCount':
      return stats.highIntensityCount >= need;
    case 'maxMonthDays':
      return stats.maxMonthDays >= need;
    // 'external': 감정 목록만으로는 판정할 수 없어 호출부가 직접 부여한다
    // (emotion-controller / mood-changer / monthly-completion).
    default:
      return false;
  }
}

export function computeQualifiedBadgeTypes({ emotions, consecutiveDays } = {}) {
  const records = Array.isArray(emotions) ? emotions : [];
  const streak = Number.isFinite(consecutiveDays) ? consecutiveDays : 0;
  const stats = summarize(records);

  return BADGE_CATALOG
    .filter((card) => meetsRule(card, stats, streak))
    .map((card) => card.type);
}
