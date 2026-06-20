export const EMOTIONS_COLLECTION = 'emotions';

function requireFirestore(deps) {
  for (const key of ['db', 'collection', 'query', 'where', 'getDocs']) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

function requireEmotionWriteFirestore(deps) {
  for (const key of ['db', 'doc', 'setDoc']) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

function requireEmotionReadFirestore(deps) {
  for (const key of ['db', 'doc', 'getDoc']) {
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

export function studentEmotionConditions({ school, grade, class: cls, number }) {
  return [
    ['school', '==', school],
    ['grade', '==', grade],
    ['class', '==', cls],
    ['studentNumber', '==', number],
  ];
}

export function classEmotionDateConditions({ school, grade, class: cls, date }) {
  const conditions = [['date', '==', date]];
  if (school) conditions.push(['school', '==', school]);
  if (grade) conditions.push(['grade', '==', grade]);
  if (cls) conditions.push(['class', '==', cls]);
  return conditions;
}

async function fetchEmotionRecordsByConditions(conditions, deps) {
  const fs = requireFirestore(deps);
  const ref = fs.collection(fs.db, EMOTIONS_COLLECTION);
  const q = fs.query(ref, ...conditions.map(([field, op, value]) => fs.where(field, op, value)));
  const snap = await fs.getDocs(q);
  return docsFromSnapshot(snap);
}

export async function fetchStudentEmotionRecords(args, deps) {
  return fetchEmotionRecordsByConditions(studentEmotionConditions(args), deps);
}

export async function fetchClassEmotionRecordsByDate(args, deps) {
  return fetchEmotionRecordsByConditions(classEmotionDateConditions(args), deps);
}

// orderByField: optional [field, direction] pair, e.g. ['date', 'asc'].
export async function queryEmotions(conditions = [], deps, orderByField) {
  const fs = requireFirestore(deps);
  const ref = fs.collection(fs.db, EMOTIONS_COLLECTION);
  const constraints = conditions.map(([field, op, value]) => fs.where(field, op, value));
  if (orderByField && fs.orderBy) {
    constraints.push(fs.orderBy(orderByField[0], orderByField[1] || 'asc'));
  }
  const q = fs.query(ref, ...constraints);
  const snap = await fs.getDocs(q);
  return docsFromSnapshot(snap);
}

// 조건에 매칭되는 문서를 조회한 뒤 updateFn(docData)이 반환한 부분 업데이트를 각 문서에 적용.
// updateFn이 null/undefined를 반환하면 해당 문서는 건너뜀(불필요한 쓰기 방지).
export async function batchUpdateEmotionsByConditions(conditions, updateFn, deps) {
  const fs = requireFirestore(deps);
  if (!deps?.updateDoc) throw new Error('Missing Firestore dependency: updateDoc');
  const ref = fs.collection(fs.db, EMOTIONS_COLLECTION);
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

export function emotionRecordDocId({ school, grade, class: cls, number, date }) {
  return `${school}_${grade}_${cls}_${number}_${date}`;
}

export async function saveEmotionRecord(args, deps) {
  const fs = requireEmotionWriteFirestore(deps);
  const id = args.id || emotionRecordDocId(args);
  const ref = fs.doc(fs.db, EMOTIONS_COLLECTION, id);
  await fs.setDoc(ref, args.payload);
  return { id, ...args.payload };
}

export async function fetchEmotionRecordById(id, deps) {
  const fs = requireEmotionReadFirestore(deps);
  const snap = await fs.getDoc(fs.doc(fs.db, EMOTIONS_COLLECTION, id));
  if (!snap?.exists?.()) {
    return null;
  }
  return { id, ...snap.data() };
}

export async function deleteEmotionById(id, deps) {
  if (!deps?.db || !deps?.doc || !deps?.deleteDoc) {
    throw new Error('Missing Firestore dependency: db, doc, or deleteDoc');
  }
  const ref = deps.doc(deps.db, EMOTIONS_COLLECTION, id);
  await deps.deleteDoc(ref);
  return { id };
}

export async function deleteEmotionsByConditions(conditions = [], deps) {
  if (!deps?.db || !deps?.collection || !deps?.query || !deps?.where || !deps?.getDocs || !deps?.deleteDoc) {
    throw new Error('Missing Firestore dependency for deleteEmotionsByConditions');
  }
  const ref = deps.collection(deps.db, EMOTIONS_COLLECTION);
  const q = deps.query(ref, ...conditions.map(([field, op, value]) => deps.where(field, op, value)));
  const snap = await deps.getDocs(q);
  const docs = Array.isArray(snap?.docs) ? snap.docs : [];
  await Promise.all(docs.map((docSnap) => deps.deleteDoc(docSnap.ref)));
  return { deletedCount: docs.length };
}
