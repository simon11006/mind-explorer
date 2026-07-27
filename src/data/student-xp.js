/*
 * 학생 XP/레벨 — 기존 Firestore 활동 기록에서 파생 계산한다(쓰기 없음).
 * 검사 저장 경로는 전부 classic 소유(수정 금지)라 "저장 시 적립" 훅을 꽂을 수 없고,
 * 파생 계산은 과거 기록 소급 반영 + 이중 적립 원천 차단이라는 장점이 있다.
 * 근거: docs/superpowers/specs/2026-07-10-student-home-gamification-design.md
 */

import { totalBadgeXp } from './badge-catalog.js';

export const XP_RULES = {
  emotionRecord: 10, // 감정나침반 하루 기록(emotions는 결정적 doc id = 하루 1개)
  testComplete: 30, // sct/htp/pitr/kfd/personality/relationship 검사 1건
  worryVisit: 3, // 고민망원경 하루 첫 방문
  worryPost: 5, // 고민망원경 글 1건
  worryComment: 1, // 고민망원경 댓글 1건
  worryCommentSelected: 5, // 작성자가 채택한 댓글 추가 보너스
  worrySolved: 5, // 내가 쓴 고민 글을 '해결됨'으로 표시했을 때
  learnedWord: 5, // 감정 단어 1개 학습(emotionWordProgress)
  learningLevelPassed: 25, // 감정 학습 레벨 통과(한 단계의 단어 전부 학습) 보너스
  // 성장 카드는 카드마다 난이도가 달라 정액이 아니다 — badge-catalog.js의 tier별
  // 3~30xp를 카드별로 합산한다(totalBadgeXp). 아래 값은 카탈로그에 없는 옛 카드의
  // 하위 호환 기본값으로만 남는다.
  badge: 3,
};

export const MAX_STUDENT_LEVEL = 30;

const TEST_KEYS = ['sct', 'htp', 'pitr', 'kfd', 'personality', 'relationship'];

// '마음 친구' 진화 시스템 — 활동으로 XP를 모으면 나와 함께하는 마음 친구가 자라난다.
// (2026-07-10 사용자 피드백: 직함형 칭호보다 학생이 애착을 갖고 키우는 펫이 흥미를 끈다.)
export const LEVEL_BANDS = [
  { from: 1, to: 2, title: '마음알', icon: '🥚', story: '따뜻하게 품어주면 곧 깨어나요' },
  { from: 3, to: 4, title: '삐악이', icon: '🐣', story: '알에서 깨어났어요! 매일 마음을 들려주세요' },
  { from: 5, to: 7, title: '통통이', icon: '🐥', story: '무럭무럭 자라는 중이에요' },
  { from: 8, to: 10, title: '파랑새', icon: '🐦', story: '드디어 하늘을 날 수 있어요' },
  { from: 11, to: 14, title: '지혜 부엉이', icon: '🦉', story: '마음을 읽는 지혜가 생겼어요' },
  { from: 15, to: 19, title: '하늘왕 독수리', icon: '🦅', story: '어떤 마음도 씩씩하게 마주해요' },
  { from: 20, to: MAX_STUDENT_LEVEL, title: '전설의 마음 드래곤', icon: '🐉', story: '마음의 힘을 모두 깨운 전설의 친구!' },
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

function sameActor(value, studentId) {
  return String(value ?? '') === String(studentId ?? '');
}

export function computeWorryXp({ worryPosts, dailyActivities, studentId } = {}) {
  const posts = Array.isArray(worryPosts) ? worryPosts : [];
  const visits = (dailyActivities || []).filter((record) => record?.activity === 'worryVisit');
  const ownPosts = studentId
    ? posts.filter((post) => sameActor(post?.authorId ?? post?.studentId, studentId))
    : posts;
  const ownComments = posts.flatMap((post) => post?.comments || [])
    .filter((comment) => studentId && sameActor(comment?.authorId, studentId) && !comment?.isTeacher);
  // 고민을 스스로 매듭지은 경험을 인정한다 — markWorryPostSolved()가 solved: true를 쓴다.
  const solvedOwnPosts = ownPosts.filter((post) => post?.solved === true);

  const visitXp = visits.length * XP_RULES.worryVisit;
  const postXp = ownPosts.length * XP_RULES.worryPost;
  const commentXp = ownComments.length * XP_RULES.worryComment;
  const selectedCommentXp = ownComments.filter((comment) => comment?.liked === true).length
    * XP_RULES.worryCommentSelected;
  const solvedXp = solvedOwnPosts.length * XP_RULES.worrySolved;

  return {
    total: visitXp + postXp + commentXp + selectedCommentXp + solvedXp,
    visits: visitXp,
    posts: postXp,
    comments: commentXp,
    selectedComments: selectedCommentXp,
    solved: solvedXp,
  };
}

export function computeStudentXp({ emotions, tests, learningProgress, badges, learnedWords, worryPosts, dailyActivities, studentId } = {}) {
  const emotionXp = countArray(emotions) * XP_RULES.emotionRecord;

  let testCount = 0;
  for (const key of TEST_KEYS) testCount += countArray(tests?.[key]);
  const testXp = testCount * XP_RULES.testComplete;

  const worry = computeWorryXp({
    worryPosts: Array.isArray(worryPosts) ? worryPosts : tests?.worry,
    dailyActivities,
    studentId,
  });
  const worryXp = worry.total;

  const passedCount = Array.isArray(learningProgress)
    ? learningProgress.filter((p) => p && p.passed === true).length
    : 0;
  const learningXp = passedCount * XP_RULES.learningLevelPassed;

  const wordXp = countLearnedWords(learnedWords) * XP_RULES.learnedWord;

  // 카드마다 경험치가 다르므로 개수 × 정액이 아니라 카드별 합계를 쓴다.
  const badgeXp = totalBadgeXp(Array.isArray(badges) ? badges : []);

  const breakdown = {
    emotions: emotionXp,
    tests: testXp,
    worry: worryXp,
    worryDetails: worry,
    learning: learningXp,
    words: wordXp,
    badges: badgeXp,
  };
  const totalXp = emotionXp + testXp + worryXp + learningXp + wordXp + badgeXp;
  return { totalXp, breakdown };
}

// 현재 밴드 다음의 진화 정보(마지막 밴드면 null).
export function nextEvolution(level) {
  const idx = LEVEL_BANDS.findIndex((b) => level >= b.from && level <= b.to);
  const next = LEVEL_BANDS[idx + 1];
  return next ? { level: next.from, title: next.title, icon: next.icon } : null;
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
      story: band.story,
      nextEvolution: null,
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
    story: band.story,
    nextEvolution: nextEvolution(level),
    totalXp: xp,
    xpInLevel,
    xpForNext,
    xpToNext: xpForNext - xpInLevel,
    progressPercent: Math.min(100, Math.round((xpInLevel / xpForNext) * 100)),
  };
}
