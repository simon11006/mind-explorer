import { describe, expect, it, vi } from 'vitest';
import { fetchExplorerRankings, fetchClassExplorerRanking } from '../../src/data/class-explorer-ranking-repository.js';
import { XP_RULES } from '../../src/data/student-xp.js';

// 컬렉션명별로 다른 문서를 돌려주는 가짜 Firestore. class-explorer-ranking-repository.js가
// 13개 컬렉션을 school 필드로 한 번씩만 조회한다는 계약을 그대로 흉내낸다.
function fakeDeps(docsByCollection = {}) {
  const collectionCalls = [];
  return {
    collectionCalls,
    db: { name: 'db' },
    collection: vi.fn((db, name) => { collectionCalls.push(name); return { kind: 'collection', name }; }),
    query: vi.fn((ref) => ({ ref })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    getDocs: vi.fn(async (q) => {
      const name = q.ref.name;
      const docs = docsByCollection[name] || [];
      return { docs: docs.map((data, i) => ({ id: `${name}-${i}`, data: () => data })) };
    }),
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
