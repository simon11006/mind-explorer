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
