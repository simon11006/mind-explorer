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

export function normalizeMinReasonLength(value, fallback = 30) {
  return typeof value === 'number' && value > 0 ? value : fallback;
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
