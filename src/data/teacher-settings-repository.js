export const TEACHERS_COLLECTION = 'teachers';

function requireFirestore(deps) {
  for (const key of ['db', 'collection', 'query', 'where', 'getDocs']) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

export function teacherClassConditions({ school, grade, class: cls }) {
  return [
    ['school', '==', school],
    ['grade', '==', String(grade)],
    ['class', '==', String(cls)],
  ];
}

export function normalizeMinReasonLength(value, fallback = 30) {
  return typeof value === 'number' && value > 0 ? value : fallback;
}

export async function fetchTeacherMinReasonLength(args, deps) {
  const fs = requireFirestore(deps);
  const ref = fs.collection(fs.db, TEACHERS_COLLECTION);
  const q = fs.query(
    ref,
    ...teacherClassConditions(args).map(([field, op, value]) => fs.where(field, op, value))
  );
  const snap = await fs.getDocs(q);
  if (snap.empty) {
    return null;
  }
  return normalizeMinReasonLength(snap.docs[0].data().minReasonLength);
}
