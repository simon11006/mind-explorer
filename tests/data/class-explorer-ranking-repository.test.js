import { describe, expect, it, vi } from 'vitest';
import {
  fetchExplorerRankings, fetchClassExplorerRanking, fetchExplorerRankingsWithChanges,
} from '../../src/data/class-explorer-ranking-repository.js';
import { XP_RULES } from '../../src/data/student-xp.js';

// 컬렉션명별로 다른 문서를 돌려주는 가짜 Firestore. class-explorer-ranking-repository.js가
// 13개 컬렉션을 school 필드로 한 번씩만 조회한다는 계약을 그대로 흉내낸다.
// snapshotDocs: 순위 스냅샷 저장소(explorer_ranking_snapshots)용 문서 맵 — doc id로 조회한다.
function fakeDeps(docsByCollection = {}, snapshotDocs = {}) {
  const collectionCalls = [];
  const setDocCalls = [];
  return {
    collectionCalls,
    setDocCalls,
    db: { name: 'db' },
    collection: vi.fn((db, name) => { collectionCalls.push(name); return { kind: 'collection', name }; }),
    query: vi.fn((ref) => ({ ref })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    getDocs: vi.fn(async (q) => {
      const name = q.ref.name;
      const docs = docsByCollection[name] || [];
      return { docs: docs.map((data, i) => ({ id: `${name}-${i}`, data: () => data })) };
    }),
    doc: vi.fn((db, collection, id) => ({ collection, id })),
    getDoc: vi.fn(async (ref) => {
      const data = snapshotDocs[ref.id];
      return { exists: () => data != null, data: () => data };
    }),
    setDoc: vi.fn(async (ref, data) => { setDocCalls.push({ id: ref.id, data }); }),
  };
}

const identity = { school: '한국초', grade: '4', class: '1' };

describe('class explorer ranking repository', () => {
  it('컬렉션마다 한 번씩만 조회한다(이달의 순위 때문에 두 번 조회하지 않는다)', async () => {
    const deps = fakeDeps();
    await fetchExplorerRankings(identity, deps);
    // SOURCES 배열 길이(13개 컬렉션) — students, emotions, sct, htp, pitr, kfd,
    // personality, relationship, worry, learning, words, badges, dailyActivities.
    expect(deps.collectionCalls).toHaveLength(13);
    expect(new Set(deps.collectionCalls).size).toBe(13);
  });

  it('class/grade/school 누적 순위와 monthly(이달의 순위)를 함께 돌려준다', async () => {
    const deps = fakeDeps({
      students: [{ school: '한국초', grade: '4', class: '1', number: '1', name: '권율' }],
      emotions: [{ school: '한국초', grade: '4', class: '1', studentNumber: 1, date: '2026-08-05' }],
    });
    const result = await fetchExplorerRankings(identity, deps, '2026-08');

    expect(Object.keys(result).sort()).toEqual(['class', 'grade', 'monthly', 'school']);
    expect(result.class.map((row) => row.name)).toEqual(['권율']);
    expect(result.monthly.map((row) => [row.name, row.totalXp])).toEqual([['권율', XP_RULES.emotionRecord]]);
  });

  it('month를 생략하면 이번 달로 계산한다', async () => {
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 15);
    const lastMonth = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}-15`;

    const deps = fakeDeps({
      students: [{ school: '한국초', grade: '4', class: '1', number: '1', name: '권율' }],
      emotions: [{ school: '한국초', grade: '4', class: '1', studentNumber: 1, date: lastMonth }],
    });
    const result = await fetchExplorerRankings(identity, deps);

    // 지난달 기록뿐이라 이번 달(기본값) 순위에는 XP가 안 잡혀야 한다.
    expect(result.monthly.find((row) => row.name === '권율').totalXp).toBe(0);
    expect(thisMonth).not.toBe(lastMonth.substring(0, 7));
  });

  it('fetchClassExplorerRanking은 그대로 반 누적 순위만 돌려준다(하위 호환)', async () => {
    const deps = fakeDeps({
      students: [{ school: '한국초', grade: '4', class: '1', number: '1', name: '권율' }],
      emotions: [{ school: '한국초', grade: '4', class: '1', studentNumber: 1, date: '2026-01-01' }],
    });
    const rows = await fetchClassExplorerRanking(identity, deps);
    expect(rows.map((row) => [row.name, row.totalXp])).toEqual([['권율', XP_RULES.emotionRecord]]);
  });
});

// 2026-09-06: "전날 6등이었는데 지금 3등이면 ▲3처럼 보여달라"는 요청.
describe('fetchExplorerRankingsWithChanges', () => {
  const students = [
    { school: '한국초', grade: '4', class: '1', number: '1', name: '권율' },
    { school: '한국초', grade: '4', class: '1', number: '2', name: '지우' },
  ];

  it('어제 스냅샷이 있으면 각 scope 행에 rankChange를 붙인다', async () => {
    // 오늘: emotions 기록 2건인 지우가 1위, 0건인 권율이 2위.
    const deps = fakeDeps(
      {
        students,
        emotions: [{ school: '한국초', grade: '4', class: '1', studentNumber: 2, date: '2026-09-06' }],
      },
      {
        // 어제는 반대였다(권율 1위, 지우 2위) — studentKey는 "school|grade|class|number".
        '한국초_4_1_class_2026-09-05': { ranks: { '한국초|4|1|1': 1, '한국초|4|1|2': 2 } },
      },
    );
    const result = await fetchExplorerRankingsWithChanges(identity, deps, '2026-09', { now: new Date(2026, 8, 6) });

    const jiwoo = result.class.find((row) => row.name === '지우');
    const gwonyul = result.class.find((row) => row.name === '권율');
    expect(jiwoo.rankChange).toEqual({ type: 'up', delta: 1 });
    expect(gwonyul.rankChange).toEqual({ type: 'down', delta: 1 });
  });

  it('어제 스냅샷이 없으면(첫 사용일) rankChange가 전부 null이다', async () => {
    const deps = fakeDeps({ students, emotions: [] });
    const result = await fetchExplorerRankingsWithChanges(identity, deps, '2026-09');
    expect(result.class.every((row) => row.rankChange === null)).toBe(true);
  });

  // 2026-09-06 정정: "어제"가 아니라 "기록이 있는 가장 최근 날"과 비교해야 한다
  // (주말을 넘겨 어제·그제 기록이 없어도, 지난 금요일 기록으로 비교돼야 한다).
  it('어제·그제 기록이 없어도 그 이전 기록이 있으면 그것과 비교한다', async () => {
    const deps = fakeDeps(
      {
        students,
        emotions: [{ school: '한국초', grade: '4', class: '1', studentNumber: 2, date: '2026-09-06' }],
      },
      {
        // 지난 금요일(09-03) 기록만 있고 그 뒤 주말(09-04, 09-05)엔 아무도 화면을 안 열었다.
        '한국초_4_1_class_2026-09-03': { ranks: { '한국초|4|1|1': 1, '한국초|4|1|2': 2 } },
      },
    );
    const result = await fetchExplorerRankingsWithChanges(identity, deps, '2026-09', { now: new Date(2026, 8, 6) });
    const jiwoo = result.class.find((row) => row.name === '지우');
    expect(jiwoo.rankChange).toEqual({ type: 'up', delta: 1 });
  });

  // 2026-09-06 요청: "토·일요일처럼 기록이 없는 날엔 금요일에 보여준 화면을 그대로
  // 다시 보여주면 된다" — 오늘 계산한 등수가 최근 스냅샷과 완전히 같으면(=오늘은 새
  // 활동이 없었던 날) 새로 비교하지 말고 그 스냅샷이 저장해 둔 배지를 그대로 재사용한다.
  it('오늘 등수가 최근 스냅샷과 완전히 같으면(주말 등) 그 스냅샷의 배지를 그대로 재사용한다', async () => {
    const deps = fakeDeps(
      {
        students,
        // 권율만 XP가 있어 1위, 지우는 0으로 2위 — 동점이면 공동 1위가 되어(1224 방식)
        // 스냅샷의 서로 다른 등수(1/2)와 못 맞춰보므로 등수를 갈라 둔다.
        emotions: [{ school: '한국초', grade: '4', class: '1', studentNumber: 1, date: '2026-09-01' }],
      },
      {
        // 금요일 스냅샷: 등수는 오늘(일요일)과 완전히 같고, 그날 자신의 배지(목요일 대비)도 저장돼 있다.
        '한국초_4_1_class_2026-09-04': {
          ranks: { '한국초|4|1|1': 1, '한국초|4|1|2': 2 },
          changes: {
            '한국초|4|1|1': { type: 'up', delta: 3 },
            '한국초|4|1|2': { type: 'new' },
          },
        },
      },
    );
    // "오늘" = 일요일(2026-09-06). 오늘 emotions가 비어 있어 실계산 등수가 금요일과 같다.
    const result = await fetchExplorerRankingsWithChanges(identity, deps, '2026-09', { now: new Date(2026, 8, 6) });

    const gwonyul = result.class.find((row) => row.name === '권율');
    const jiwoo = result.class.find((row) => row.name === '지우');
    // "오늘 vs 금요일"이 아니라 금요일 자신이 갖고 있던 배지(금요일 vs 목요일)가 그대로 나와야 한다.
    expect(gwonyul.rankChange).toEqual({ type: 'up', delta: 3 });
    expect(jiwoo.rankChange).toEqual({ type: 'new' });
  });

  it('재사용한 날도 오늘 날짜로 스냅샷을 남기되, 원래 배지를 그대로 옮겨 저장한다', async () => {
    const deps = fakeDeps(
      {
        students,
        emotions: [{ school: '한국초', grade: '4', class: '1', studentNumber: 1, date: '2026-09-01' }],
      },
      {
        '한국초_4_1_class_2026-09-04': {
          ranks: { '한국초|4|1|1': 1, '한국초|4|1|2': 2 },
          changes: { '한국초|4|1|1': { type: 'same' }, '한국초|4|1|2': { type: 'same' } },
        },
      },
    );
    await fetchExplorerRankingsWithChanges(identity, deps, '2026-09', { now: new Date(2026, 8, 6) });
    const classSave = deps.setDocCalls.find((call) => call.data.scope === 'class');
    expect(classSave.data.date).toBe('2026-09-06'); // 오늘 날짜로는 저장됨
    expect(classSave.data.changes).toEqual({
      '한국초|4|1|1': { type: 'same' }, '한국초|4|1|2': { type: 'same' },
    });
  });

  it('class/grade/school/monthly 네 범위 모두 오늘 등수를 스냅샷으로 저장한다', async () => {
    const deps = fakeDeps({ students, emotions: [] });
    await fetchExplorerRankingsWithChanges(identity, deps, '2026-09');
    const savedScopes = deps.setDocCalls.map((call) => call.data.scope).sort();
    expect(savedScopes).toEqual(['class', 'grade', 'monthly', 'school']);
  });

  it('includeMonthlyChanges=false면 monthly는 저장도 비교도 하지 않는다(지난 달 조회 중)', async () => {
    const deps = fakeDeps({ students, emotions: [] });
    const result = await fetchExplorerRankingsWithChanges(identity, deps, '2026-07', { includeMonthlyChanges: false });
    const savedScopes = deps.setDocCalls.map((call) => call.data.scope).sort();
    expect(savedScopes).toEqual(['class', 'grade', 'school']);
    expect(result.monthly.every((row) => row.rankChange === null)).toBe(true);
  });
});
