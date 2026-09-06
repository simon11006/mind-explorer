import { describe, it, expect, vi } from 'vitest';
import {
  todayYmd, yesterdayYmd, saveRankingSnapshot, loadLatestRankingSnapshot,
} from '../../src/data/explorer-ranking-snapshots-repository.js';

describe('todayYmd / yesterdayYmd', () => {
  it('로컬 자정 기준 YYYY-MM-DD를 만들고, 어제는 하루 전 날짜다', () => {
    const now = new Date(2026, 8, 6, 15, 30); // 2026-09-06 (월은 0-based)
    expect(todayYmd(now)).toBe('2026-09-06');
    expect(yesterdayYmd(now)).toBe('2026-09-05');
  });

  it('월/연도 경계를 정확히 넘는다', () => {
    const now = new Date(2026, 0, 1, 0, 30); // 2026-01-01
    expect(yesterdayYmd(now)).toBe('2025-12-31');
  });
});

const identity = { school: '한국초', grade: '4', class: '1' };

function makeDeps() {
  const setDoc = vi.fn().mockResolvedValue(undefined);
  const getDoc = vi.fn();
  const doc = vi.fn((db, collection, id) => ({ db, collection, id }));
  return { db: {}, doc, setDoc, getDoc };
}

describe('saveRankingSnapshot', () => {
  it('오늘 날짜, scope, 등수 맵을 문서로 저장한다', async () => {
    const deps = makeDeps();
    const now = new Date(2026, 8, 6);
    const rows = [{ key: 'k1', rank: 1 }, { key: 'k2', rank: 2 }];
    const ok = await saveRankingSnapshot(identity, 'class', rows, deps, { now });
    expect(ok).toBe(true);
    expect(deps.setDoc).toHaveBeenCalledTimes(1);
    const [, payload] = deps.setDoc.mock.calls[0];
    expect(payload).toMatchObject({
      school: '한국초', grade: '4', class: '1', scope: 'class', month: null, date: '2026-09-06',
      ranks: { k1: 1, k2: 2 },
    });
  });

  // 2026-09-06 추가: 주말·방학에 "그날 보여준 화면을 그대로 재생"하려면, 그날 실제로
  // 표시한 배지(rankChange)도 등수와 함께 저장해 둬야 한다.
  it('각 행의 rankChange를 changes 맵으로 함께 저장한다', async () => {
    const deps = makeDeps();
    const rows = [
      { key: 'k1', rank: 1, rankChange: { type: 'up', delta: 2 } },
      { key: 'k2', rank: 2, rankChange: { type: 'same' } },
      { key: 'k3', rank: 3, rankChange: null },
    ];
    await saveRankingSnapshot(identity, 'class', rows, deps, { now: new Date(2026, 8, 6) });
    const [, payload] = deps.setDoc.mock.calls[0];
    expect(payload.changes).toEqual({
      k1: { type: 'up', delta: 2 },
      k2: { type: 'same' },
      k3: null,
    });
  });

  it('rankChange가 아예 없는 행은 changes에 null로 저장한다(하위 호환)', async () => {
    const deps = makeDeps();
    await saveRankingSnapshot(identity, 'class', [{ key: 'k1', rank: 1 }], deps, { now: new Date(2026, 8, 6) });
    const [, payload] = deps.setDoc.mock.calls[0];
    expect(payload.changes).toEqual({ k1: null });
  });

  it('monthly는 month를 함께 저장하고, scope별로 다른 문서 id를 쓴다(같은 학교 안에서 안 섞임)', async () => {
    const deps = makeDeps();
    const now = new Date(2026, 8, 6);
    await saveRankingSnapshot(identity, 'monthly', [{ key: 'k1', rank: 1 }], deps, { month: '2026-09', now });
    const [docArgs, payload] = deps.setDoc.mock.calls[0];
    expect(payload.month).toBe('2026-09');
    expect(docArgs.id).toContain('monthly');
    expect(docArgs.id).toContain('2026-09');
  });

  it('school 범위는 학년·반 구분 없이 학교 단위 문서 id를 쓴다', async () => {
    const deps = makeDeps();
    await saveRankingSnapshot(identity, 'school', [{ key: 'k1', rank: 1 }], deps, { now: new Date(2026, 8, 6) });
    const [docArgs] = deps.setDoc.mock.calls[0];
    expect(docArgs.id).not.toContain('_4_'); // grade가 문서 id에 안 들어가야 한다
  });

  it('저장이 실패해도(권한 등) 예외를 던지지 않고 false를 반환한다', async () => {
    const deps = makeDeps();
    deps.setDoc.mockRejectedValue(new Error('permission-denied'));
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const ok = await saveRankingSnapshot(identity, 'class', [], deps);
    expect(ok).toBe(false);
    warnSpy.mockRestore();
  });
});

// docId에 박힌 날짜별로 다른 문서를 돌려주는 가짜 getDoc — 어느 날짜까지 거슬러
// 올라가는지를 검증하려면 요청받은 날짜별로 존재 여부가 달라야 한다.
function fakeGetDocByDate(existingByDate) {
  return vi.fn((ref) => {
    const date = ref.id.slice(-10); // 문서 id 맨 끝 10글자 = YYYY-MM-DD
    const entry = existingByDate[date];
    return Promise.resolve({
      exists: () => entry != null,
      data: () => (entry ? { ranks: entry.ranks ?? entry, changes: entry.changes ?? {} } : undefined),
    });
  });
}

describe('loadLatestRankingSnapshot', () => {
  it('어제 날짜 문서가 있으면 { ranks, changes }를 돌려준다', async () => {
    const deps = makeDeps();
    const now = new Date(2026, 8, 6); // 오늘 2026-09-06, 어제 2026-09-05
    deps.getDoc = fakeGetDocByDate({
      '2026-09-05': { ranks: { k1: 3 }, changes: { k1: { type: 'up', delta: 1 } } },
    });
    const result = await loadLatestRankingSnapshot(identity, 'class', deps, { now });
    expect(result).toEqual({ ranks: { k1: 3 }, changes: { k1: { type: 'up', delta: 1 } } });
  });

  // 2026-09-06 요청: "어제"만 보지 말고 기록이 있는 가장 최근 날을 기준으로 하자
  // (주말·방학처럼 며칠 화면을 안 열어 어제 기록이 없는 경우).
  it('어제 기록이 없으면 그 이전으로 거슬러 올라가 가장 최근 기록을 쓴다', async () => {
    const deps = makeDeps();
    const now = new Date(2026, 8, 6); // 오늘 2026-09-06
    // 어제(09-05)·그제(09-04) 기록 없음, 지난 금요일(09-03)에만 있음 — 주말을 건너뛴 상황.
    deps.getDoc = fakeGetDocByDate({ '2026-09-03': { ranks: { k1: 7 } } });
    const result = await loadLatestRankingSnapshot(identity, 'class', deps, { now });
    expect(result.ranks).toEqual({ k1: 7 });
  });

  it('여러 날짜에 기록이 있으면 그중 가장 최근 것을 쓴다(오래된 기록에 덮이지 않는다)', async () => {
    const deps = makeDeps();
    const now = new Date(2026, 8, 6);
    deps.getDoc = fakeGetDocByDate({
      '2026-09-05': { ranks: { k1: 2 } }, // 어제 — 이게 우선이어야 한다
      '2026-09-01': { ranks: { k1: 9 } }, // 더 오래된 기록
    });
    const result = await loadLatestRankingSnapshot(identity, 'class', deps, { now });
    expect(result.ranks).toEqual({ k1: 2 });
  });

  it('최근 2주 안에 기록이 전혀 없으면(첫 사용일 등) null을 돌려준다', async () => {
    const deps = makeDeps();
    deps.getDoc = fakeGetDocByDate({});
    const result = await loadLatestRankingSnapshot(identity, 'class', deps, { now: new Date(2026, 8, 6) });
    expect(result).toBeNull();
  });

  it('조회 실패도 null로 처리하고 예외를 던지지 않는다', async () => {
    const deps = makeDeps();
    deps.getDoc.mockRejectedValue(new Error('오프라인'));
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = await loadLatestRankingSnapshot(identity, 'class', deps);
    expect(result).toBeNull();
    warnSpy.mockRestore();
  });
});
