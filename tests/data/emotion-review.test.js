import { describe, it, expect } from 'vitest';
import {
  EMOTION_REVIEW_DAILY_COUNT,
  pickDailyReviewEmotions,
  reviewSeed,
} from '../../src/data/emotion-review.js';
import { EMOTION_CATALOG } from '../../src/data/emotion-catalog.js';

const ALL = EMOTION_CATALOG;
const seedFor = (studentKey, ymd) => reviewSeed({ studentKey, ymd });

describe('pickDailyReviewEmotions', () => {
  it('기본으로 하루 10개를 고른다', () => {
    const picked = pickDailyReviewEmotions(ALL, { seed: seedFor('A초_5_2_7', '2026-08-26') });
    expect(picked).toHaveLength(EMOTION_REVIEW_DAILY_COUNT);
    expect(new Set(picked.map((e) => e.name)).size).toBe(EMOTION_REVIEW_DAILY_COUNT);
  });

  it('고른 감정은 모두 원본 목록 안에 있다', () => {
    const names = new Set(ALL.map((e) => e.name));
    const picked = pickDailyReviewEmotions(ALL, { seed: seedFor('A초_5_2_7', '2026-08-26') });
    for (const emotion of picked) expect(names.has(emotion.name)).toBe(true);
  });

  it('같은 학생이 같은 날 다시 들어오면 같은 10개다', () => {
    const seed = seedFor('A초_5_2_7', '2026-08-26');
    const first = pickDailyReviewEmotions(ALL, { seed }).map((e) => e.name);
    const again = pickDailyReviewEmotions(ALL, { seed }).map((e) => e.name);
    expect(again).toEqual(first);
  });

  it('날짜가 바뀌면 다른 10개를 고른다', () => {
    const today = pickDailyReviewEmotions(ALL, { seed: seedFor('A초_5_2_7', '2026-08-26') }).map((e) => e.name);
    const tomorrow = pickDailyReviewEmotions(ALL, { seed: seedFor('A초_5_2_7', '2026-08-27') }).map((e) => e.name);
    expect(tomorrow).not.toEqual(today);
  });

  it('학생마다 다른 묶음을 받는다(같을 필요 없음)', () => {
    const a = pickDailyReviewEmotions(ALL, { seed: seedFor('A초_5_2_7', '2026-08-26') }).map((e) => e.name);
    const b = pickDailyReviewEmotions(ALL, { seed: seedFor('A초_5_2_8', '2026-08-26') }).map((e) => e.name);
    expect(b).not.toEqual(a);
  });

  it('여러 날에 걸쳐 골고루 나온다(한 감정만 반복되지 않는다)', () => {
    const seen = new Set();
    for (let day = 1; day <= 20; day += 1) {
      const ymd = `2026-09-${String(day).padStart(2, '0')}`;
      pickDailyReviewEmotions(ALL, { seed: seedFor('A초_5_2_7', ymd) }).forEach((e) => seen.add(e.name));
    }
    // 20일이면 60개 중 상당수를 훑는다 — 씨앗이 날짜만 바뀌어도 충분히 흩어지는지 확인.
    expect(seen.size).toBeGreaterThan(40);
  });

  it('배운 감정이 10개보다 적으면 있는 만큼만 준다', () => {
    const small = ALL.slice(0, 4);
    const picked = pickDailyReviewEmotions(small, { seed: seedFor('A초_3_1_1', '2026-08-26') });
    expect(picked).toHaveLength(4);
    expect(new Set(picked.map((e) => e.name)).size).toBe(4);
  });

  it('빈 목록과 잘못된 입력은 빈 배열', () => {
    expect(pickDailyReviewEmotions([], { seed: 'x' })).toEqual([]);
    expect(pickDailyReviewEmotions(null, { seed: 'x' })).toEqual([]);
    expect(pickDailyReviewEmotions(undefined)).toEqual([]);
  });

  it('개수를 지정할 수 있다', () => {
    const picked = pickDailyReviewEmotions(ALL, { seed: seedFor('A초_5_2_7', '2026-08-26'), count: 3 });
    expect(picked).toHaveLength(3);
  });
});
