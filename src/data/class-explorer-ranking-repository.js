import { buildClassExplorerRanking, buildExplorerRankings, buildMonthlyClassRanking } from './class-explorer-ranking.js';
import { currentYearMonth } from './dates.js';
import { attachRankChanges, ranksMatchSnapshot } from './rank-change.js';
import { loadLatestRankingSnapshot, saveRankingSnapshot } from './explorer-ranking-snapshots-repository.js';

const SOURCES = [
  ['students', 'students', 'school'],
  ['emotions', 'emotions', 'school'],
  ['sct', 'sct_tests', 'student.school'],
  ['htp', 'htp_tests', 'studentInfo.school'],
  ['pitr', 'pitr_tests', 'student.school'],
  ['kfd', 'kfd_tests', 'studentInfo.school'],
  ['personality', 'personalityResults', 'school'],
  ['relationship', 'relationshipResults', 'school'],
  ['worry', 'worryPosts', 'school'],
  ['learning', 'emotionLearningProgress', 'school'],
  ['words', 'emotionWordProgress', 'school'],
  ['badges', 'student_badges', 'school'],
  ['dailyActivities', 'studentDailyActivities', 'school'],
];

function snapshotDocs(snapshot) {
  return (snapshot?.docs || []).map((item) => ({ id: item.id, ...item.data() }));
}

async function fetchSchoolSources(identity, deps) {
  const results = await Promise.all(SOURCES.map(async ([key, collectionName, schoolField]) => {
    try {
      const ref = deps.collection(deps.db, collectionName);
      const q = deps.query(ref, deps.where(schoolField, '==', identity.school));
      const snapshot = await deps.getDocs(q);
      return [key, snapshotDocs(snapshot)];
    } catch (error) {
      console.warn(`마음 탐험 순위 집계 일부 실패(${collectionName}):`, error);
      return [key, []];
    }
  }));
  return Object.fromEntries(results);
}

// 학교 단위로 한 번만 조회한 sources를 그대로 재사용해 "이달의 순위"까지 함께 계산한다
// (Firestore 재조회 없음). month를 생략하면 이번 달로 계산한다.
export async function fetchExplorerRankings(identity, deps, month = currentYearMonth()) {
  const sources = await fetchSchoolSources(identity, deps);
  return {
    ...buildExplorerRankings(sources.students, sources, identity),
    monthly: buildMonthlyClassRanking(sources.students, sources, identity, month),
  };
}

export async function fetchClassExplorerRanking(identity, deps) {
  const sources = await fetchSchoolSources(identity, deps);
  return buildClassExplorerRanking(sources.students, sources, identity);
}

// fetchExplorerRankings + "등수 변동" 배지. 각 scope의 오늘 등수는 이미 계산됐으니,
// 기록이 있는 가장 최근 날짜(대개 어제, 며칠 비었으면 그 이전)의 스냅샷과 비교해
// rankChange를 각 행에 붙이고 오늘 등수를 다시 스냅샷으로 남긴다.
//
// 2026-09-06 정정: 오늘 계산한 등수가 그 스냅샷의 등수와 완전히 같으면("오늘은 새로
// 기록된 활동이 없는 날" — 주말·방학 등) 오늘을 그 스냅샷과 비교하지 않는다. 그러면
// 전부 "변동 없음"이 되어, 정작 그 스냅샷 자신이 그 전날 대비 어떻게 움직였는지가
// 화면에서 사라져 버린다(금요일에 이미 보여준 "목요일 대비 변동"이 주말엔 안 보이게
// 됨). 대신 그 스냅샷이 저장해 둔 배지를 그대로 재사용한다 — "금요일에 보이던 화면을
// 그대로 다시 보여준다"는 것과 같다. 월요일처럼 실제로 새 활동이 있으면(등수가
// 달라지면) 평소처럼 새로 비교한다.
//
// includeMonthlyChanges: 교사 화면은 "월별 순위"에서 지난 달도 조회할 수 있는데, 지난
// 달은 이미 끝난 기간이라 등수 변동이 의미 없다(그 달을 보고 있다고 오늘 날짜의
// 스냅샷을 남기면 다음에 엉뚱한 비교 기준이 된다). 이번 달을 보고 있을 때만 true로
// 넘긴다. 학생 화면은 이달의 순위만 보여주므로 항상 true.
export async function fetchExplorerRankingsWithChanges(
  identity, deps, month = currentYearMonth(), { includeMonthlyChanges = true, now = new Date() } = {},
) {
  const rankings = await fetchExplorerRankings(identity, deps, month);
  const scopes = ['class', 'grade', 'school', ...(includeMonthlyChanges ? ['monthly'] : [])];
  const scopeMonth = (scope) => (scope === 'monthly' ? month : undefined);

  const latestSnapshots = await Promise.all(
    scopes.map((scope) => loadLatestRankingSnapshot(identity, scope, deps, { month: scopeMonth(scope), now })),
  );

  const result = { ...rankings };
  scopes.forEach((scope, index) => {
    const liveRows = rankings[scope] || [];
    const latest = latestSnapshots[index]; // { ranks, changes } | null
    const isNonRecordingDay = ranksMatchSnapshot(liveRows, latest?.ranks);
    const rowsWithChanges = isNonRecordingDay
      ? liveRows.map((row) => ({ ...row, rankChange: latest.changes?.[row.key] ?? null }))
      : attachRankChanges(liveRows, latest?.ranks || null);
    result[scope] = rowsWithChanges;
    // 오늘 등수(+오늘 실제로 보여줄 배지) 저장은 화면 표시를 막을 이유가 없어 기다리지
    // 않는다(실패해도 조용히 넘어가고 다음 조회 때 다시 시도된다).
    saveRankingSnapshot(identity, scope, rowsWithChanges, deps, { month: scopeMonth(scope), now });
  });
  if (!includeMonthlyChanges) {
    result.monthly = (rankings.monthly || []).map((row) => ({ ...row, rankChange: null }));
  }
  return result;
}
