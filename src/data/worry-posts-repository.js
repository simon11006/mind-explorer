function requireFirestore(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

export async function createWorryPost(payload, deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'addDoc']);
  return fs.addDoc(fs.collection(fs.db, 'worryPosts'), payload);
}

export async function updateWorryPost(id, payload, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'updateDoc']);
  await fs.updateDoc(fs.doc(fs.db, 'worryPosts', id), payload);
  return { id, ...payload };
}

export async function deleteWorryPost(id, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'deleteDoc']);
  await fs.deleteDoc(fs.doc(fs.db, 'worryPosts', id));
  return { id };
}
