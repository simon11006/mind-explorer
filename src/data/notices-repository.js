// 공지(안내 팝업) 리포지토리 — 단일 문서 system/notice 와 noticeHistory 컬렉션의
// 쓰기를 ESM 경계로 모은다. 관리자 공지 기능 전용이며 학생 데이터·cascade와 무관하다.

const SYSTEM_NOTICE = ['system', 'notice'];
const NOTICE_HISTORY = 'noticeHistory';

function requireFirestore(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

export async function saveSystemNotice(payload, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'setDoc']);
  await fs.setDoc(fs.doc(fs.db, ...SYSTEM_NOTICE), payload);
  return { ...payload };
}

export async function updateSystemNotice(payload, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'updateDoc']);
  await fs.updateDoc(fs.doc(fs.db, ...SYSTEM_NOTICE), payload);
  return { ...payload };
}

export async function deleteSystemNotice(deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'deleteDoc']);
  await fs.deleteDoc(fs.doc(fs.db, ...SYSTEM_NOTICE));
  return { ok: true };
}

export async function addNoticeHistory(payload, deps) {
  const fs = requireFirestore(deps, ['db', 'collection', 'addDoc']);
  return fs.addDoc(fs.collection(fs.db, NOTICE_HISTORY), payload);
}

export async function updateNoticeHistoryEntry(docId, payload, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'updateDoc']);
  await fs.updateDoc(fs.doc(fs.db, NOTICE_HISTORY, docId), payload);
  return { id: docId, ...payload };
}

export async function deleteNoticeHistoryEntry(docId, deps) {
  const fs = requireFirestore(deps, ['db', 'doc', 'deleteDoc']);
  await fs.deleteDoc(fs.doc(fs.db, NOTICE_HISTORY, docId));
  return { id: docId };
}
