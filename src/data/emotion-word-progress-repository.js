import {
  wordProgressDocId,
  normalizeWordMap,
  buildWordProgressPayload,
} from './emotion-word-progress.js';

export const EMOTION_WORD_PROGRESS_COLLECTION = 'emotionWordProgress';

function requireFirestore(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

export async function fetchStudentWordProgress({ school, grade, class: cls, number }, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'getDoc']);
  const id = wordProgressDocId(school, grade, cls, number);
  const snap = await fs.getDoc(fs.doc(fs.db, EMOTION_WORD_PROGRESS_COLLECTION, id));
  if (!snap || !snap.exists()) return {};
  return normalizeWordMap(snap.data()?.words);
}

// setDoc(merge:true) — words 맵에 단어 1개만 병합되므로 기존 학습 기록은 보존된다.
export async function saveLearnedWord({ student, emotionName, ymd, now }, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'setDoc']);
  const id = wordProgressDocId(student.school, student.grade, student.class, student.number);
  const ref = fs.doc(fs.db, EMOTION_WORD_PROGRESS_COLLECTION, id);
  await fs.setDoc(ref, buildWordProgressPayload({ student, emotionName, ymd, now }), { merge: true });
}
