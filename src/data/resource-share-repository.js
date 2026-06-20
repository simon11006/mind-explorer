function requireFirestore(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

// orderByField: optional [field, direction] pair, e.g. ['createdAt', 'desc'].
export async function queryResourcePosts(conditions = [], deps, orderByField) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'getDocs']);
  const ref = fs.collection(fs.db, 'resourceShare');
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
