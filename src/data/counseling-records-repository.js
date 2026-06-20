function requireFirestore(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

export async function updateCounselingRecordStatus(id, status, deps, now = () => new Date().toISOString()) {
  const fs = requireFirestore(deps, ['db', 'doc', 'updateDoc']);
  const payload = {
    status,
    updatedAt: now(),
  };
  await fs.updateDoc(fs.doc(fs.db, 'counselingRecords', id), payload);
  return { id, ...payload };
}

export async function saveCounselingRecord(id, payload, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'setDoc']);
  await fs.setDoc(fs.doc(fs.db, 'counselingRecords', id), payload);
  return { id, ...payload };
}

export async function createCounselingRecord(payload, deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'addDoc']);
  return fs.addDoc(fs.collection(fs.db, 'counselingRecords'), payload);
}

export async function updateCounselingRecord(id, payload, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'updateDoc']);
  await fs.updateDoc(fs.doc(fs.db, 'counselingRecords', id), payload);
  return { id, ...payload };
}

export async function deleteCounselingRecord(id, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'deleteDoc']);
  await fs.deleteDoc(fs.doc(fs.db, 'counselingRecords', id));
  return { id };
}

// 조건에 매칭되는 문서를 조회한 뒤 updateFn(docData)이 반환한 부분 업데이트를 각 문서에 적용.
// updateFn이 null/undefined를 반환하면 해당 문서는 건너뜀(불필요한 쓰기 방지).
export async function batchUpdateCounselingRecordsByConditions(conditions, updateFn, deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs', 'updateDoc']);
  const ref = fs.collection(fs.db, 'counselingRecords');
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

export async function queryCounselingRecords(conditions = [], deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs']);
  const ref = fs.collection(fs.db, 'counselingRecords');
  const q = fs.query(ref, ...conditions.map(([field, op, value]) => fs.where(field, op, value)));
  const snap = await fs.getDocs(q);
  const out = [];
  snap.forEach((docSnap) => out.push({ id: docSnap.id, ...docSnap.data() }));
  return out;
}
