/*
 * 감정 복습하기 — 지금까지 배운 감정 중 하루 10개를 골라 다시 살펴본다.
 *
 * 고르는 규칙(2026-08-26 요청):
 * - 하루에 10개. 학생마다 같을 필요는 없다.
 * - 같은 날 다시 들어오면 같은 10개(새로고침마다 바뀌면 복습이 안 된다).
 * - 날짜가 바뀌면 다시 무작위로 10개.
 * 그래서 난수를 쓰지 않고 "학생키 + 날짜"를 씨앗으로 하는 결정적 셔플을 쓴다.
 */

export const EMOTION_REVIEW_DAILY_COUNT = 10;

// FNV-1a 32비트 해시 — 씨앗 문자열을 정수로.
function hashSeed(seed) {
  let hash = 0x811c9dc5;
  const text = String(seed || '');
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

// mulberry32 — 씨앗 하나로 재현 가능한 난수열.
function mulberry32(seedInt) {
  let a = seedInt >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function reviewSeed({ studentKey = '', ymd = '' } = {}) {
  return `${studentKey}|${ymd}`;
}

/*
 * pool에서 count개를 씨앗 기반으로 골라 돌려준다.
 * pool이 count보다 적으면 있는 만큼 전부(순서만 섞어서) 돌려준다.
 */
export function pickDailyReviewEmotions(pool, { seed = '', count = EMOTION_REVIEW_DAILY_COUNT } = {}) {
  const list = Array.isArray(pool) ? pool.slice() : [];
  if (list.length === 0) return [];
  const rand = mulberry32(hashSeed(seed));
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const swap = list[i];
    list[i] = list[j];
    list[j] = swap;
  }
  const take = Math.max(1, parseInt(count, 10) || EMOTION_REVIEW_DAILY_COUNT);
  return list.slice(0, Math.min(take, list.length));
}
