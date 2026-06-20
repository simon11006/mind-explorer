export const TEST_RESULT_COLLECTIONS = {
  sct: 'sct_tests',
  htp: 'htp_tests',
  pitr: 'pitr_tests',
  kfd: 'kfd_tests',
  personality: 'personalityResults',
  relationship: 'relationshipResults',
  worry: 'worryPosts',
};

function collectionNameForType(type) {
  const collectionName = TEST_RESULT_COLLECTIONS[type];
  if (!collectionName) {
    throw new Error(`Unknown test result type: ${type}`);
  }
  return collectionName;
}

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

export function getTestResultCollection(type) {
  return collectionNameForType(type);
}

export async function createTestResult(type, payload, deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'addDoc']);
  const ref = fs.collection(fs.db, collectionNameForType(type));
  return fs.addDoc(ref, payload);
}

export async function updateTestResult(type, id, payload, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'updateDoc']);
  const ref = fs.doc(fs.db, collectionNameForType(type), id);
  await fs.updateDoc(ref, payload);
  return { id, ...payload };
}

export async function fetchTestResult(type, id, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'getDoc']);
  const snap = await fs.getDoc(fs.doc(fs.db, collectionNameForType(type), id));
  if (!snap?.exists?.()) {
    return null;
  }
  return { id: snap.id, ...snap.data() };
}

// orderByField: optional [field, direction] pair, e.g. ['testDate', 'desc'].
export async function queryTestResults(type, conditions = [], deps, orderByField) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs']);
  const ref = fs.collection(fs.db, collectionNameForType(type));
  const constraints = conditions.map(([field, op, value]) => fs.where(field, op, value));
  if (orderByField && fs.orderBy) {
    constraints.push(fs.orderBy(orderByField[0], orderByField[1] || 'asc'));
  }
  const q = fs.query(ref, ...constraints);
  const snap = await fs.getDocs(q);
  return docsFromSnapshot(snap);
}

export async function deleteTestResult(type, id, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'deleteDoc']);
  const ref = fs.doc(fs.db, collectionNameForType(type), id);
  await fs.deleteDoc(ref);
  return { id };
}

// 조건에 매칭되는 문서를 조회한 뒤 updateFn(docData)이 반환한 부분 업데이트를 각 문서에 적용.
// updateFn이 null/undefined를 반환하면 해당 문서는 건너뜀(불필요한 쓰기 방지).
export async function batchUpdateTestResultsByConditions(type, conditions, updateFn, deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs']);
  if (!deps?.updateDoc) throw new Error('Missing Firestore dependency: updateDoc');
  const ref = fs.collection(fs.db, collectionNameForType(type));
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

// 조건으로 매칭되는 문서를 조회해 모두 삭제하는 cascade 프리미티브.
// query→doc.ref 삭제를 경계 안에 캡슐화한다.
export async function deleteTestResultsByConditions(type, conditions = [], deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs', 'deleteDoc']);
  const ref = fs.collection(fs.db, collectionNameForType(type));
  const q = fs.query(ref, ...conditions.map(([field, op, value]) => fs.where(field, op, value)));
  const snap = await fs.getDocs(q);
  const docs = Array.isArray(snap?.docs) ? snap.docs : [];
  await Promise.all(docs.map((docSnap) => fs.deleteDoc(docSnap.ref)));
  return { deletedCount: docs.length };
}
