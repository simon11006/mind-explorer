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

export async function queryCounselingRecords(conditions = [], deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs']);
  const ref = fs.collection(fs.db, 'counselingRecords');
  const q = fs.query(ref, ...conditions.map(([field, op, value]) => fs.where(field, op, value)));
  const snap = await fs.getDocs(q);
  const out = [];
  snap.forEach((docSnap) => out.push({ id: docSnap.id, ...docSnap.data() }));
  return out;
}
