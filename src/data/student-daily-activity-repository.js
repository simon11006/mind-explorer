function requireDeps(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) throw new Error(`Missing Firestore dependency: ${key}`);
  }
}

function safeIdPart(value) {
  return encodeURIComponent(String(value ?? '')).replaceAll('%', '_');
}

export function studentActivityActorId(student = {}) {
  if (student.id !== undefined && student.id !== null && student.id !== '') return String(student.id);
  return [student.school, student.grade, student.class, student.number]
    .map((value) => String(value ?? ''))
    .join('_');
}

export function studentDailyActivityId(student, activity, date) {
  return [studentActivityActorId(student), activity, date].map(safeIdPart).join('__');
}

export async function recordStudentDailyActivity(student, activity, date, points, deps) {
  requireDeps(deps, ['db', 'doc', 'setDoc']);
  const actorId = studentActivityActorId(student);
  const id = studentDailyActivityId(student, activity, date);
  const payload = {
    studentId: actorId,
    school: student.school || '',
    grade: String(student.grade ?? ''),
    class: String(student.class ?? ''),
    studentNumber: String(student.number ?? ''),
    activity,
    date,
    points,
  };
  await deps.setDoc(deps.doc(deps.db, 'studentDailyActivities', id), payload, { merge: true });
  return { id, ...payload };
}

export async function fetchStudentDailyActivities(student, deps) {
  requireDeps(deps, ['db', 'collection', 'query', 'where', 'getDocs']);
  const ref = deps.collection(deps.db, 'studentDailyActivities');
  const q = deps.query(ref, deps.where('studentId', '==', studentActivityActorId(student)));
  const snapshot = await deps.getDocs(q);
  return (snapshot?.docs || []).map((item) => ({ ...item.data(), id: item.id }));
}
