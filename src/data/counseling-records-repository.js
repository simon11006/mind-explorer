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
