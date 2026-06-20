export function mealSchoolCacheKey({ school, grade, class: cls }) {
  return `${school}_${grade}_${cls}`.replace(/[^\p{L}\p{N}_]/gu, '');
}

function requireFirestore(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

export async function fetchMealSchoolInfo(user, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'getDoc']);
  const key = mealSchoolCacheKey(user);
  const snap = await fs.getDoc(fs.doc(fs.db, 'schoolSettings', key));
  if (!snap?.exists?.()) {
    return null;
  }
  return snap.data().neisInfo || null;
}

export async function saveMealSchoolInfo(user, schoolInfo, deps, now = () => new Date().toISOString()) {
  const fs = requireFirestore(deps, ['db', 'doc', 'setDoc']);
  const key = mealSchoolCacheKey(user);
  const payload = { neisInfo: schoolInfo, savedAt: now() };
  await fs.setDoc(fs.doc(fs.db, 'schoolSettings', key), payload);
  return { id: key, ...payload };
}
