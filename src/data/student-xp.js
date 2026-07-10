/*
 * 학생 XP/레벨 — 기존 Firestore 활동 기록에서 파생 계산한다(쓰기 없음).
 * 검사 저장 경로는 전부 classic 소유(수정 금지)라 "저장 시 적립" 훅을 꽂을 수 없고,
 * 파생 계산은 과거 기록 소급 반영 + 이중 적립 원천 차단이라는 장점이 있다.
 * 근거: docs/superpowers/specs/2026-07-10-student-home-gamification-design.md
 */

export const XP_RULES = {
  emotionRecord: 10, // 감정나침반 하루 기록(emotions는 결정적 doc id = 하루 1개)
  testComplete: 30, // sct/htp/pitr/kfd/personality/relationship 검사 1건
  worryPost: 15, // 고민망원경 글 1건
  learnedWord: 5, // 감정 단어 1개 학습(emotionWordProgress)
  learningLevelPassed: 25, // 감정 학습 레벨 통과(한 단계의 단어 전부 학습) 보너스
  badge: 20, // 배지 1개
};

export const MAX_STUDENT_LEVEL = 30;

const TEST_KEYS = ['sct', 'htp', 'pitr', 'kfd', 'personality', 'relationship'];

// 칭호는 앱 세계관('마음탐험대')에 맞춰 탐험대 등급으로 성장한다.
export const LEVEL_BANDS = [
  { from: 1, to: 2, title: '새싹 탐험가', icon: '🌱' },
  { from: 3, to: 4, title: '꼬마 탐험가', icon: '🎒' },
  { from: 5, to: 7, title: '마음 탐험가', icon: '🧭' },
  { from: 8, to: 10, title: '용감한 항해사', icon: '⛵' },
  { from: 11, to: 14, title: '마음 지도 제작자', icon: '🗺️' },
  { from: 15, to: 19, title: '별빛 탐험대장', icon: '🌟' },
  { from: 20, to: MAX_STUDENT_LEVEL, title: '전설의 탐험대장', icon: '👑' },
];

export function levelTitle(level) {
  const band = LEVEL_BANDS.find((b) => level >= b.from && level <= b.to);
  return band || LEVEL_BANDS[LEVEL_BANDS.length - 1];
}

// 레벨 n → n+1 에 필요한 XP
export function xpNeededForLevel(level) {
  return 40 + (level - 1) * 20;
}

// 레벨 n 에 도달하기 위한 누적 XP (L1=0)
export function cumulativeXpForLevel(level) {
  let sum = 0;
  for (let n = 1; n < level; n += 1) sum += xpNeededForLevel(n);
  return sum;
}

function countArray(value) {
  return Array.isArray(value) ? value.length : 0;
}

function countLearnedWords(learnedWords) {
  if (Array.isArray(learnedWords)) return learnedWords.length;
  if (learnedWords && typeof learnedWords === 'object') return Object.keys(learnedWords).length;
  return 0;
}

export function computeStudentXp({ emotions, tests, learningProgress, badges, learnedWords } = {}) {
  const emotionXp = countArray(emotions) * XP_RULES.emotionRecord;

  let testCount = 0;
  for (const key of TEST_KEYS) testCount += countArray(tests?.[key]);
  const testXp = testCount * XP_RULES.testComplete;

  const worryXp = countArray(tests?.worry) * XP_RULES.worryPost;

  const passedCount = Array.isArray(learningProgress)
    ? learningProgress.filter((p) => p && p.passed === true).length
    : 0;
  const learningXp = passedCount * XP_RULES.learningLevelPassed;

  const wordXp = countLearnedWords(learnedWords) * XP_RULES.learnedWord;

  const badgeXp = countArray(badges) * XP_RULES.badge;

  const breakdown = {
    emotions: emotionXp,
    tests: testXp,
    worry: worryXp,
    learning: learningXp,
    words: wordXp,
    badges: badgeXp,
  };
  const totalXp = emotionXp + testXp + worryXp + learningXp + wordXp + badgeXp;
  return { totalXp, breakdown };
}

export function computeLevelInfo(totalXp) {
  const xp = Number.isFinite(totalXp) && totalXp > 0 ? Math.floor(totalXp) : 0;

  let level = 1;
  while (level < MAX_STUDENT_LEVEL && xp >= cumulativeXpForLevel(level + 1)) {
    level += 1;
  }

  const band = levelTitle(level);
  const base = cumulativeXpForLevel(level);

  if (level >= MAX_STUDENT_LEVEL) {
    return {
      level,
      title: band.title,
      icon: band.icon,
      totalXp: xp,
      xpInLevel: xp - base,
      xpForNext: 0,
      xpToNext: 0,
      progressPercent: 100,
    };
  }

  const xpForNext = xpNeededForLevel(level);
  const xpInLevel = xp - base;
  return {
    level,
    title: band.title,
    icon: band.icon,
    totalXp: xp,
    xpInLevel,
    xpForNext,
    xpToNext: xpForNext - xpInLevel,
    progressPercent: Math.min(100, Math.round((xpInLevel / xpForNext) * 100)),
  };
}
