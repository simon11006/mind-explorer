function requireFirestore(deps) {
  for (const key of ['db', 'collection', 'query', 'where', 'getDocs']) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

function docsFromSnapshot(snapshot) {
  if (Array.isArray(snapshot?.docs)) {
    return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
  }

  const out = [];
  snapshot?.forEach?.((docSnap) => {
    out.push({ id: docSnap.id, ...docSnap.data() });
  });
  return out;
}

function scopeConditions({ school, grade, class: cls } = {}) {
  const conditions = [];
  if (school) conditions.push(['school', '==', school]);
  if (grade) conditions.push(['grade', '==', grade]);
  if (cls) conditions.push(['class', '==', cls]);
  return conditions;
}

async function fetchByConditions(collectionName, conditions, deps) {
  const fs = requireFirestore(deps);
  const ref = fs.collection(fs.db, collectionName);
  const q = fs.query(ref, ...conditions.map(([field, op, value]) => fs.where(field, op, value)));
  const snap = await fs.getDocs(q);
  return docsFromSnapshot(snap);
}

export function pendingCounselingConditions(scope = {}) {
  return [['status', '==', 'requested'], ...scopeConditions(scope)];
}

export function unansweredWorryConditions(scope = {}) {
  return [['hasTeacherReply', '==', false], ...scopeConditions(scope)];
}

export function scheduledCounselingConditions({ date, ...scope } = {}) {
  return [['status', '==', 'scheduled'], ['date', '==', date], ...scopeConditions(scope)];
}

export function aiChatSessionDateConditions(targetDate) {
  const startOfDay = new Date(`${targetDate}T00:00:00+09:00`);
  const endOfDay = new Date(`${targetDate}T23:59:59+09:00`);
  if (Number.isNaN(startOfDay.getTime()) || Number.isNaN(endOfDay.getTime())) {
    return null;
  }
  return [
    ['startTime', '>=', startOfDay.toISOString()],
    ['startTime', '<=', endOfDay.toISOString()],
  ];
}

export async function fetchPendingCounselingRequests(scope, deps) {
  return fetchByConditions('counselingRequests', pendingCounselingConditions(scope), deps);
}

export async function fetchUnansweredWorryPosts(scope, deps) {
  return fetchByConditions('worryPosts', unansweredWorryConditions(scope), deps);
}

export async function fetchScheduledCounselingForDate(args, deps) {
  return fetchByConditions('counselingRecords', scheduledCounselingConditions(args), deps);
}

export async function fetchTodayAIChatSessions({ school, grade, class: cls, date }, deps) {
  if (!school || !grade || !cls || !date) {
    return [];
  }
  const conditions = aiChatSessionDateConditions(date);
  if (!conditions) {
    return [];
  }
  const studentIdPattern = `${school}_${grade}_${cls}_`;
  const records = await fetchByConditions('aiChatSessions', conditions, deps);
  return records.filter((record) => record.studentId && record.studentId.startsWith(studentIdPattern));
}
