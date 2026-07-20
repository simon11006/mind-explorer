import { buildClassExplorerRanking, buildExplorerRankings } from './class-explorer-ranking.js';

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

export async function fetchExplorerRankings(identity, deps) {
  const sources = await fetchSchoolSources(identity, deps);
  return buildExplorerRankings(sources.students, sources, identity);
}

export async function fetchClassExplorerRanking(identity, deps) {
  const sources = await fetchSchoolSources(identity, deps);
  return buildClassExplorerRanking(sources.students, sources, identity);
}
