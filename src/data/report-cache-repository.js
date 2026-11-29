// 교사 리포트 캐시 리포지토리 — ai_analysis_results / comprehensive_reports 컬렉션의
// 문서 단위 읽기/쓰기/삭제와 정리 쿼리를 ESM 경계로 모은다.
// 동작 보존: 클래식 t-overview.js가 docId 생성·payload 구성·검증/캐시 로직을 그대로 소유하고,
// 이 모듈은 raw Firestore 프리미티브만 담당한다.

export const REPORT_CACHE_COLLECTIONS = {
  aiAnalysis: 'ai_analysis_results',
  comprehensiveReport: 'comprehensive_reports',
};

function requireFirestore(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

function docsFromSnapshot(snapshot) {
  if (Array.isArray(snapshot?.docs)) {
    return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
  }

  const out = [];
  snapshot?.forEach?.((docSnap) => {
    out.push({ id: docSnap.id, ...docSnap.data() });
  });
  return out;
}

export async function saveReportCacheDoc(collectionName, docId, data, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'setDoc']);
  await fs.setDoc(fs.doc(fs.db, collectionName, docId), data, { merge: false });
  return { id: docId };
}

export async function fetchReportCacheDoc(collectionName, docId, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'getDoc']);
  const snap = await fs.getDoc(fs.doc(fs.db, collectionName, docId));
  if (!snap?.exists?.()) {
    return null;
  }
  return { id: snap.id, ...snap.data() };
}

export async function deleteReportCacheDoc(collectionName, docId, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'deleteDoc']);
  await fs.deleteDoc(fs.doc(fs.db, collectionName, docId));
  return { id: docId };
}

export async function queryReportCacheDocs(collectionName, conditions = [], deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs']);
  const ref = fs.collection(fs.db, collectionName);
  const q = fs.query(ref, ...conditions.map(([field, op, value]) => fs.where(field, op, value)));
  const snap = await fs.getDocs(q);
  return docsFromSnapshot(snap);
}

// 종합보고서 문서 ID. 문서 안에는 학교 정보가 없어서 이 ID로만 주인을 구분할 수 있다.
// 네 값 중 하나라도 없으면 다른 학생의 보고서와 구분할 수 없으므로 null.
export function comprehensiveReportId({ school, grade, class: cls, number } = {}) {
  const parts = [String(school ?? '').replace(/[^a-zA-Z0-9가-힣]/g, ''), grade, cls, number]
    .map((value) => String(value ?? '').trim());
  return parts.every(Boolean) ? `comprehensive_${parts.join('_')}` : null;
}

// 이 학생의 종합보고서만 지운다. 번호(studentNumber)로 찾으면 다른 학교의 같은 번호 학생
// 보고서까지 지워지므로 절대 번호만으로 조회하지 않는다. 지운 개수(0 또는 1)를 돌려준다.
export async function deleteComprehensiveReportOf(studentInfo, deps) {
  const id = comprehensiveReportId(studentInfo || {});
  if (!id) return 0;
  const { comprehensiveReport } = REPORT_CACHE_COLLECTIONS;
  if (!await fetchReportCacheDoc(comprehensiveReport, id, deps)) return 0;
  await deleteReportCacheDoc(comprehensiveReport, id, deps);
  return 1;
}
