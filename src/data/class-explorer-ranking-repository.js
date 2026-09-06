import { buildClassExplorerRanking, buildExplorerRankings, buildMonthlyClassRanking } from './class-explorer-ranking.js';
import { currentYearMonth } from './dates.js';
import { attachRankChanges } from './rank-change.js';
import { loadYesterdayRankingSnapshot, saveRankingSnapshot } from './explorer-ranking-snapshots-repository.js';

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

// fetchExplorerRankings + "전일 대비 등수 변동" 배지. 각 scope의 오늘 등수는 이미
// 계산됐으니, 어제 저장해 둔 스냅샷과 비교해 rankChange를 각 행에 붙이고 오늘 등수를
// 다시 스냅샷으로 남긴다(내일 조회할 때의 "어제"가 된다).
//
// includeMonthlyChanges: 교사 화면은 "월별 순위"에서 지난 달도 조회할 수 있는데, 지난
// 달은 이미 끝난 기간이라 "전일 대비"가 의미 없다(그 달을 보고 있다고 오늘 날짜의
// 스냅샷을 남기면 다음날 엉뚱한 비교 기준이 된다). 이번 달을 보고 있을 때만 true로
// 넘긴다. 학생 화면은 이달의 순위만 보여주므로 항상 true.
export async function fetchExplorerRankingsWithChanges(
  identity, deps, month = currentYearMonth(), { includeMonthlyChanges = true, now = new Date() } = {},
) {
  const rankings = await fetchExplorerRankings(identity, deps, month);
  const scopes = ['class', 'grade', 'school', ...(includeMonthlyChanges ? ['monthly'] : [])];
  const scopeMonth = (scope) => (scope === 'monthly' ? month : undefined);

  const yesterdayMaps = await Promise.all(
    scopes.map((scope) => loadYesterdayRankingSnapshot(identity, scope, deps, { month: scopeMonth(scope), now })),
  );
  // 오늘 등수 저장은 화면 표시를 막을 이유가 없어 기다리지 않는다(실패해도 조용히 넘어감).
  scopes.forEach((scope) => {
    saveRankingSnapshot(identity, scope, rankings[scope] || [], deps, { month: scopeMonth(scope), now });
  });

  const result = { ...rankings };
  scopes.forEach((scope, index) => {
    result[scope] = attachRankChanges(rankings[scope] || [], yesterdayMaps[index]);
  });
  if (!includeMonthlyChanges) {
    result.monthly = (rankings.monthly || []).map((row) => ({ ...row, rankChange: null }));
  }
  return result;
}
