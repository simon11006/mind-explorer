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

/*
 * 학급 전체 단어 진도(교사 화면: 단계별 미완료 명단에 "3/7 배우는 중"을 붙이기 위함).
 * 문서에 school/grade/class 필드가 함께 저장되므로 학급 조회는 그 세 값으로 한다.
 */
export async function fetchClassEmotionWordProgress({ school, grade, class: cls }, deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'query', 'where', 'getDocs']);
  const q = fs.query(
    fs.collection(fs.db, EMOTION_WORD_PROGRESS_COLLECTION),
    fs.where('school', '==', school),
    fs.where('grade', '==', grade),
    fs.where('class', '==', cls),
  );
  const snap = await fs.getDocs(q);
  const out = [];
  snap?.forEach?.((docSnap) => out.push(docSnap.data()));
  return out;
}

// setDoc(merge:true) — words 맵에 단어 1개만 병합되므로 기존 학습 기록은 보존된다.
export async function saveLearnedWord({ student, emotionName, ymd, now }, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'setDoc']);
  const id = wordProgressDocId(student.school, student.grade, student.class, student.number);
  const ref = fs.doc(fs.db, EMOTION_WORD_PROGRESS_COLLECTION, id);
  await fs.setDoc(ref, buildWordProgressPayload({ student, emotionName, ymd, now }), { merge: true });
}
