/*
 * 학급 학생들의 성격돋보기 5요인 점수(학생마다 가장 최근 검사)를 한 번에 불러온다.
 * 모둠 궁합 점수의 '성격 궁합'에 쓴다. 모둠을 구성할 때(relationship-classic.js의
 * loadStudentPersonalityData)와 같은 값 — 학생별 최신 결과의 scores — 을 쓴다.
 */
import { db, collection, query, where, getDocs } from '../../app/firebase.js';

const fsDeps = { db, collection, query, where, getDocs };

// 결과 문서들 → { 학생 번호: scores }. 학년·반은 문서마다 숫자/문자열이 섞여 있어 문자열로 비교한다.
export function latestScoresByNumber(docs, { grade, class: cls }) {
  const latest = new Map();
  (docs || []).forEach((doc) => {
    if (String(doc.grade) !== String(grade) || String(doc.class) !== String(cls)) return;
    if (!doc.scores || doc.studentNumber == null) return;
    const key = String(doc.studentNumber);
    const time = new Date(doc.timestamp || 0).getTime() || 0;
    const existing = latest.get(key);
    if (!existing || time >= existing.time) latest.set(key, { time, scores: doc.scores });
  });
  return Object.fromEntries([...latest.entries()].map(([number, value]) => [number, value.scores]));
}

export async function loadClassPersonalityScores(classInfo, deps = fsDeps) {
  if (!classInfo?.school) return {};
  const snapshot = await deps.getDocs(deps.query(
    deps.collection(deps.db, 'personalityResults'),
    deps.where('school', '==', classInfo.school),
  ));
  const docs = [];
  snapshot?.forEach?.((docSnap) => docs.push(docSnap.data()));
  return latestScoresByNumber(docs, classInfo);
}
