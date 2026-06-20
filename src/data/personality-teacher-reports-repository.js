// personalityTeacherReports 리포지토리 — 성격돋보기 교사용 보고서 캐시 컬렉션의
// 생성/조회/정리(삭제)를 ESM 경계로 모은다. query→ref 삭제 cascade를 안에 캡슐화해
// 클래식 personality-module.js가 doc.ref를 직접 다루지 않게 한다. 동작은 보존한다.

const COLLECTION = 'personalityTeacherReports';

function requireFirestore(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

export async function createPersonalityTeacherReport(payload, deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'addDoc']);
  return fs.addDoc(fs.collection(fs.db, COLLECTION), payload);
}

export async function fetchPersonalityTeacherReportByResultId(resultId, deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs']);
  const q = fs.query(fs.collection(fs.db, COLLECTION), fs.where('personalityResultId', '==', resultId));
  const snap = await fs.getDocs(q);
  const docSnap = snap?.docs?.[0];
  if (!docSnap) {
    return null;
  }
  return { id: docSnap.id, ...docSnap.data() };
}

export async function deletePersonalityTeacherReportsByResultId(resultId, deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs', 'deleteDoc']);
  const q = fs.query(fs.collection(fs.db, COLLECTION), fs.where('personalityResultId', '==', resultId));
  const snap = await fs.getDocs(q);
  const docs = snap?.docs || [];
  await Promise.all(docs.map((docSnap) => fs.deleteDoc(docSnap.ref)));
  return { deletedCount: docs.length };
}

export async function deletePersonalityTeacherReportsByStudentInfo(studentInfo, deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs', 'deleteDoc']);
  const { school, grade, class: cls, number } = studentInfo;
  const q = fs.query(
    fs.collection(fs.db, COLLECTION),
    fs.where('studentInfo.school', '==', school),
    fs.where('studentInfo.grade', '==', grade),
    fs.where('studentInfo.class', '==', cls),
    fs.where('studentInfo.number', '==', number),
  );
  const snap = await fs.getDocs(q);
  const docs = snap?.docs || [];
  await Promise.all(docs.map((docSnap) => fs.deleteDoc(docSnap.ref)));
  return { deletedCount: docs.length };
}
