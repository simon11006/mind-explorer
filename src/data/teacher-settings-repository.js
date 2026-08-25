export const TEACHERS_COLLECTION = 'teachers';

function requireFirestore(deps) {
  for (const key of ['db', 'collection', 'query', 'where', 'getDocs']) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

function requireUpdate(deps) {
  requireFirestore(deps);
  if (!deps?.updateDoc) throw new Error('Missing Firestore dependency: updateDoc');
  return deps;
}

function requireDoc(deps) {
  if (!deps?.db || !deps?.doc || !deps?.updateDoc) {
    throw new Error('Missing Firestore dependency: db, doc, or updateDoc');
  }
  return deps;
}

export function teacherClassConditions({ school, grade, class: cls }) {
  return [
    ['school', '==', school],
    ['grade', '==', String(grade)],
    ['class', '==', String(cls)],
  ];
}

/*
 * 교사 설정 화면이 "0 = 제한 없음"이라고 안내하므로 0도 유효한 저장값이다.
 * 예전엔 value > 0 만 통과시켜서, 교사가 0을 저장해도 학생은 그대로 30자를 요구받았다
 * (2026-08-25 확인). 음수·소수·비정상 값만 기본값으로 되돌린다.
 */
export function normalizeMinReasonLength(value, fallback = 30) {
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

export async function fetchTeacherMinReasonLength(args, deps) {
  const fs = requireFirestore(deps);
  const ref = fs.collection(fs.db, TEACHERS_COLLECTION);
  const q = fs.query(
    ref,
    ...teacherClassConditions(args).map(([field, op, value]) => fs.where(field, op, value))
  );
  const snap = await fs.getDocs(q);
  if (snap.empty) {
    return null;
  }
  return normalizeMinReasonLength(snap.docs[0].data().minReasonLength);
}

export async function queryTeachers(conditions = [], deps) {
  const fs = requireFirestore(deps);
  const ref = fs.collection(fs.db, TEACHERS_COLLECTION);
  const q = fs.query(ref, ...conditions.map(([field, op, value]) => fs.where(field, op, value)));
  const snap = await fs.getDocs(q);
  if (Array.isArray(snap?.docs)) {
    return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
  }
  const out = [];
  snap?.forEach?.((docSnap) => out.push({ id: docSnap.id, ...docSnap.data() }));
  return out;
}

// 조건에 매칭되는 문서를 조회한 뒤 updateFn(docData)이 반환한 부분 업데이트를 각 문서에 적용.
// updateFn이 null/undefined를 반환하면 해당 문서는 건너뜀(불필요한 쓰기 방지).
export async function batchUpdateTeachersByConditions(conditions, updateFn, deps) {
  const fs = requireFirestore(deps);
  if (!deps?.updateDoc) throw new Error('Missing Firestore dependency: updateDoc');
  const ref = fs.collection(fs.db, TEACHERS_COLLECTION);
  const q = fs.query(ref, ...conditions.map(([field, op, value]) => fs.where(field, op, value)));
  const snap = await fs.getDocs(q);
  const docs = Array.isArray(snap?.docs) ? snap.docs : [];
  let updatedCount = 0;
  await Promise.all(docs.map(async (docSnap) => {
    const update = updateFn({ id: docSnap.id, ...docSnap.data() });
    if (!update) return;
    await fs.updateDoc(docSnap.ref, update);
    updatedCount++;
  }));
  return { updatedCount };
}

export async function updateTeacherByUserId(userId, payload, deps) {
  const fs = requireUpdate(deps);
  const ref = fs.collection(fs.db, TEACHERS_COLLECTION);
  const q = fs.query(ref, fs.where('id', '==', userId));
  const snap = await fs.getDocs(q);
  if (snap.empty) return null;
  const update = { ...payload, updatedAt: new Date() };
  await fs.updateDoc(snap.docs[0].ref, update);
  return { id: snap.docs[0].id, ...update };
}

export async function updateTeacherById(docId, payload, deps) {
  const fs = requireDoc(deps);
  const ref = fs.doc(fs.db, TEACHERS_COLLECTION, docId);
  const update = { ...payload, updatedAt: new Date() };
  await fs.updateDoc(ref, update);
  return { id: docId, ...update };
}

export async function createTeacher(payload, deps) {
  if (!deps?.db || !deps?.collection || !deps?.addDoc) {
    throw new Error('Missing Firestore dependency: db, collection, or addDoc');
  }
  const ref = deps.collection(deps.db, TEACHERS_COLLECTION);
  return deps.addDoc(ref, payload);
}

export async function deleteTeacherById(docId, deps) {
  if (!deps?.db || !deps?.doc || !deps?.deleteDoc) {
    throw new Error('Missing Firestore dependency: db, doc, or deleteDoc');
  }
  await deps.deleteDoc(deps.doc(deps.db, TEACHERS_COLLECTION, docId));
  return { id: docId };
}
