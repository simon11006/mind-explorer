import {
  buildProgressPayload,
  progressDocId,
} from './emotion-learning-progress.js';

export const EMOTION_LEARNING_PROGRESS_COLLECTION = 'emotionLearningProgress';

function docsFromSnapshot(snapshot) {
  const out = [];
  snapshot?.forEach?.((docSnap) => {
    out.push(docSnap.data());
  });
  return out;
}

function requireFirestore(deps) {
  for (const key of ['db', 'doc', 'collection', 'query', 'where', 'getDocs', 'setDoc']) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

export async function saveEmotionLearningProgressRecord(args, deps) {
  const fs = requireFirestore(deps);
  const payload = buildProgressPayload(args);
  const id = progressDocId(args.school, args.grade, args.class, args.number, args.level);
  const ref = fs.doc(fs.db, EMOTION_LEARNING_PROGRESS_COLLECTION, id);
  await fs.setDoc(ref, payload, { merge: true });
  return true;
}

export async function fetchStudentEmotionLearningProgress({ school, grade, class: cls, number }, deps) {
  const fs = requireFirestore(deps);
  const q = fs.query(
    fs.collection(fs.db, EMOTION_LEARNING_PROGRESS_COLLECTION),
    fs.where('school', '==', school),
    fs.where('grade', '==', grade),
    fs.where('class', '==', cls),
    fs.where('studentNumber', '==', number)
  );
  const snap = await fs.getDocs(q);
  return docsFromSnapshot(snap);
}

export async function fetchClassEmotionLearningProgress({ school, grade, class: cls }, deps) {
  const fs = requireFirestore(deps);
  const q = fs.query(
    fs.collection(fs.db, EMOTION_LEARNING_PROGRESS_COLLECTION),
    fs.where('school', '==', school),
    fs.where('grade', '==', grade),
    fs.where('class', '==', cls)
  );
  const snap = await fs.getDocs(q);
  return docsFromSnapshot(snap);
}
