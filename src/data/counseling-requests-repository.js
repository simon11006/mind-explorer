function requireFirestore(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

export async function saveCounselingRequest(id, payload, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'setDoc']);
  await fs.setDoc(fs.doc(fs.db, 'counselingRequests', id), payload);
  return { id, ...payload };
}

export async function updateCounselingRequest(id, payload, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'updateDoc']);
  await fs.updateDoc(fs.doc(fs.db, 'counselingRequests', id), payload);
  return { id, ...payload };
}

export async function deleteCounselingRequest(id, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'deleteDoc']);
  await fs.deleteDoc(fs.doc(fs.db, 'counselingRequests', id));
  return { id };
}

// orderByField: optional [field, direction] pair, e.g. ['date', 'desc'].
export async function queryCounselingRequests(conditions = [], deps, orderByField) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs']);
  const ref = fs.collection(fs.db, 'counselingRequests');
  const constraints = conditions.map(([field, op, value]) => fs.where(field, op, value));
  if (orderByField && fs.orderBy) {
    constraints.push(fs.orderBy(orderByField[0], orderByField[1] || 'asc'));
  }
  const q = fs.query(ref, ...constraints);
  const snap = await fs.getDocs(q);
  const out = [];
  snap.forEach((docSnap) => out.push({ id: docSnap.id, ...docSnap.data() }));
  return out;
}
