import { describe, it, expect } from 'vitest';
import { attachRankChanges, ranksMatchSnapshot } from '../../src/data/rank-change.js';

function row(key, rank) {
  return { key, rank, name: key };
}

describe('attachRankChanges', () => {
  it('스냅샷이 없으면(첫 사용일 등) 모든 행에 rankChange: null을 붙인다', () => {
    const rows = [row('a', 1), row('b', 2)];
    const result = attachRankChanges(rows, null);
    expect(result.every((r) => r.rankChange === null)).toBe(true);
  });

  // 사용자 예시: 전날 6등이었는데 지금 등수가 더 나쁜 숫자면 "내려갔다"
  it('등수 숫자가 커지면(더 나빠지면) down과 하락폭을 붙인다', () => {
    const rows = [row('a', 12)];
    const result = attachRankChanges(rows, { a: 6 });
    expect(result[0].rankChange).toEqual({ type: 'down', delta: 6 });
  });

  it('등수 숫자가 작아지면(더 좋아지면) up과 상승폭을 붙인다', () => {
    const rows = [row('a', 3)];
    const result = attachRankChanges(rows, { a: 9 });
    expect(result[0].rankChange).toEqual({ type: 'up', delta: 6 });
  });

  it('등수가 그대로면 same을 붙인다', () => {
    const rows = [row('a', 5)];
    const result = attachRankChanges(rows, { a: 5 });
    expect(result[0].rankChange).toEqual({ type: 'same' });
  });

  it('어제 스냅샷에 없던 학생(신규 참여)은 new를 붙인다', () => {
    const rows = [row('a', 1)];
    const result = attachRankChanges(rows, { b: 1 });
    expect(result[0].rankChange).toEqual({ type: 'new' });
  });

  it('원본 행 데이터는 그대로 보존한다', () => {
    const rows = [{ key: 'a', rank: 1, name: '권율', totalXp: 120 }];
    const result = attachRankChanges(rows, { a: 2 });
    expect(result[0]).toMatchObject({ key: 'a', rank: 1, name: '권율', totalXp: 120 });
  });
});

// 2026-09-06 요청: 토·일요일처럼 새 기록이 없는 날은 오늘을 스냅샷과 비교하지 말고
// 스냅샷 자신의 배지를 재생해야 한다 — 그 판단 기준.
describe('ranksMatchSnapshot', () => {
  it('스냅샷이 없으면(첫 사용일) false다 — 비교 대상 자체가 없다', () => {
    expect(ranksMatchSnapshot([row('a', 1)], null)).toBe(false);
  });

  it('등수가 전부 완전히 같으면 true다(오늘은 기록하는 날이 아님)', () => {
    const rows = [row('a', 1), row('b', 2)];
    expect(ranksMatchSnapshot(rows, { a: 1, b: 2 })).toBe(true);
  });

  it('한 명이라도 등수가 다르면 false다(새 활동이 있었음)', () => {
    const rows = [row('a', 1), row('b', 2)];
    expect(ranksMatchSnapshot(rows, { a: 1, b: 3 })).toBe(false);
  });

  it('인원 수가 다르면(전학 등) false다', () => {
    const rows = [row('a', 1)];
    expect(ranksMatchSnapshot(rows, { a: 1, b: 2 })).toBe(false);
  });
});
