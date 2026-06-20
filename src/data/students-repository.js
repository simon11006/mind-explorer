export const STUDENTS_COLLECTION = 'students';

function requireFirestore(deps) {
  for (const key of ['db', 'collection', 'query', 'where', 'getDocs']) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

function firstDocData(snapshot) {
  if (snapshot.empty || !snapshot.docs?.length) {
    return null;
  }
  const first = snapshot.docs[0];
  return { id: first.id, ...first.data() };
}

async function fetchFirstStudentByConditions(conditions, deps) {
  const fs = requireFirestore(deps);
  const ref = fs.collection(fs.db, STUDENTS_COLLECTION);
  const q = fs.query(ref, ...conditions.map(([field, op, value]) => fs.where(field, op, value)));
  const snap = await fs.getDocs(q);
  return firstDocData(snap);
}

export function studentClassIdentityConditions({ school, grade, class: cls, number }) {
  return [
    ['school', '==', school],
    ['grade', '==', grade],
    ['class', '==', cls],
    ['number', '==', number],
  ];
}

export function studentNameNumberConditions({ name, number }) {
  return [
    ['name', '==', name],
    ['number', '==', number],
  ];
}

export async function fetchStudentByClassIdentity(args, deps) {
  return fetchFirstStudentByConditions(studentClassIdentityConditions(args), deps);
}

export async function fetchStudentByNameNumber(args, deps) {
  return fetchFirstStudentByConditions(studentNameNumberConditions(args), deps);
}

export async function fetchStudentById(docId, deps) {
  if (!deps?.db || !deps?.doc || !deps?.getDoc) {
    throw new Error('Missing Firestore dependency: db, doc, or getDoc');
  }
  const snap = await deps.getDoc(deps.doc(deps.db, STUDENTS_COLLECTION, docId));
  if (!snap?.exists?.()) {
    return null;
  }
  return { id: snap.id, ...snap.data() };
}

export async function queryStudents(conditions = [], deps) {
  const fs = requireFirestore(deps);
  const ref = fs.collection(fs.db, STUDENTS_COLLECTION);
  const q = fs.query(ref, ...conditions.map(([field, op, value]) => fs.where(field, op, value)));
  const snap = await fs.getDocs(q);
  const out = [];
  snap.forEach((docSnap) => out.push({ id: docSnap.id, ...docSnap.data() }));
  return out;
}

export async function updateStudentById(docId, payload, deps) {
  if (!deps?.db || !deps?.doc || !deps?.updateDoc) {
    throw new Error('Missing Firestore dependency: db, doc, or updateDoc');
  }
  const ref = deps.doc(deps.db, STUDENTS_COLLECTION, docId);
  const update = { ...payload, updatedAt: new Date() };
  await deps.updateDoc(ref, update);
  return { id: docId, ...update };
}

export async function createStudent(payload, deps) {
  if (!deps?.db || !deps?.collection || !deps?.addDoc) {
    throw new Error('Missing Firestore dependency: db, collection, or addDoc');
  }
  const ref = deps.collection(deps.db, STUDENTS_COLLECTION);
  return deps.addDoc(ref, payload);
}

export async function deleteStudentById(docId, deps) {
  if (!deps?.db || !deps?.doc || !deps?.deleteDoc) {
    throw new Error('Missing Firestore dependency: db, doc, or deleteDoc');
  }
  await deps.deleteDoc(deps.doc(deps.db, STUDENTS_COLLECTION, docId));
  return { id: docId };
}
