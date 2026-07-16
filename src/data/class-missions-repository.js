/*
 * 선생님 미션(classMissions) 레포지토리.
 * 문서: { school, grade, class, type, testId, title, url, message, startDate, dueDate, createdAt }
 * grade/class는 계정마다 문자열/숫자가 섞여 있어(기존 관행) school만 서버 쿼리하고
 * 나머지는 String() 비교로 메모리 필터한다.
 * 설계: docs/superpowers/specs/2026-07-10-student-home-gamification-design.md
 */

export const CLASS_MISSIONS_COLLECTION = 'classMissions';

function requireFirestore(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

function sameClass(doc, { grade, class: cls }) {
  return String(doc.grade) === String(grade) && String(doc.class) === String(cls);
}

export async function fetchClassMissions({ school, grade, class: cls }, deps) {
  if (!school || grade == null || cls == null || grade === '' || cls === '') return [];
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs']);

  const ref = fs.collection(fs.db, CLASS_MISSIONS_COLLECTION);
  const q = fs.query(ref, fs.where('school', '==', school));
  const snap = await fs.getDocs(q);

  const out = [];
  for (const docSnap of snap.docs || []) {
    const data = { id: docSnap.id, ...docSnap.data() };
    if (sameClass(data, { grade, class: cls })) out.push(data);
  }
  out.sort((a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || '')));
  return out;
}

export async function createClassMission(mission, deps) {
  const {
    school, grade, class: cls, type = 'test', testId, title, url, message, startDate, dueDate, now,
  } = mission || {};
  const isLink = type === 'link';
  if (!school || grade == null || cls == null || !dueDate || (isLink ? (!title || !url) : !testId)) {
    throw new Error('classMission 필수 필드 누락');
  }
  const fs = requireFirestore(deps, ['db', 'collection', 'addDoc']);

  const createdAt = now || new Date().toISOString();
  const payload = {
    school,
    grade,
    class: cls,
    type: isLink ? 'link' : 'test',
    testId: isLink ? '' : testId,
    title: isLink ? title : '',
    url: isLink ? url : '',
    message: message || '',
    startDate: startDate || createdAt.substring(0, 10),
    dueDate,
    createdAt,
  };
  const ref = fs.collection(fs.db, CLASS_MISSIONS_COLLECTION);
  const docRef = await fs.addDoc(ref, payload);
  return docRef.id;
}

export async function deleteClassMission(missionId, deps) {
  if (!missionId) throw new Error('missionId가 필요합니다');
  const fs = requireFirestore(deps, ['db', 'doc', 'deleteDoc']);
  await fs.deleteDoc(fs.doc(fs.db, CLASS_MISSIONS_COLLECTION, missionId));
}
