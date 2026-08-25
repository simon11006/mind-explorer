import { buildClassExplorerRanking, buildExplorerRankings, buildMonthlyClassRanking } from './class-explorer-ranking.js';
import { currentYearMonth } from './dates.js';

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
