import { buildClassExplorerRanking } from './class-explorer-ranking.js';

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
];

function snapshotDocs(snapshot) {
  return (snapshot?.docs || []).map((item) => ({ id: item.id, ...item.data() }));
}

export async function fetchClassExplorerRanking(identity, deps) {
  const results = await Promise.all(SOURCES.map(async ([key, collectionName, schoolField]) => {
    try {
      const ref = deps.collection(deps.db, collectionName);
      const q = deps.query(ref, deps.where(schoolField, '==', identity.school));
      const snapshot = await deps.getDocs(q);
      return [key, snapshotDocs(snapshot)];
    } catch (error) {
      console.warn(`우리 반 탐험대 집계 일부 실패(${collectionName}):`, error);
      return [key, []];
    }
  }));
  const sources = Object.fromEntries(results);
  return buildClassExplorerRanking(sources.students, sources, identity);
}
