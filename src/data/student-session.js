// 로그인한 학생의 정보를 최신으로 유지한다. 교사가 번호나 소속을 바꿨는데 학생 화면이 예전 정보를
// 계속 쓰면, 새 기록이 예전 번호에 저장되어 그 번호의 다음 학생과 섞인다.
// 반드시 학생 문서 ID로만 확인한다. 이름이나 번호로 다시 찾으면 다른 학생의 정보로 바뀔 수 있다.
import { fetchStudentById } from './students-repository.js';

const STORAGE_KEY = 'currentUser';
const FIELDS = ['school', 'grade', 'class', 'number', 'name'];

function isStudentUser(user) {
  return Boolean(user?.id) && !user.isTeacher && !user.isAdmin;
}

function readSavedUser(storage) {
  try {
    return JSON.parse(storage.getItem(STORAGE_KEY) || 'null');
  } catch (_error) {
    return null;
  }
}

// 같은 객체를 고쳐, 이미 이 객체를 들고 있는 화면도 새 정보를 쓰게 한다.
function copyLatest(user, latest) {
  const changes = FIELDS.filter((field) => latest[field] !== undefined && latest[field] !== user[field]);
  changes.forEach((field) => { user[field] = latest[field]; });
  return changes.length > 0;
}

function updateSavedUser(id, latest, storage) {
  const saved = readSavedUser(storage);
  if (!isStudentUser(saved) || saved.id !== id || !copyLatest(saved, latest)) return false;
  storage.setItem(STORAGE_KEY, JSON.stringify(saved));
  return true;
}

// 최신 정보를 반영한 user를 돌려준다. 찾지 못하거나 조회에 실패하면 그대로 돌려준다.
export async function refreshStudentUser(user, deps) {
  if (!isStudentUser(user)) return user;
  try {
    const latest = await fetchStudentById(user.id, deps);
    if (!latest) return user;
    copyLatest(user, latest);
    updateSavedUser(user.id, latest, deps.storage);
  } catch (error) {
    console.warn('학생의 최신 정보를 확인하지 못했습니다:', error);
  }
  return user;
}

// 로그인한 학생 문서를 실시간으로 확인한다. 로그인 상태가 바뀔 때마다 sync()를 부른다.
export function startStudentSessionWatch({ db, doc, onSnapshot, state, storage, onChanged, onRemoved }) {
  let watchedId = null;
  let unsubscribe = null;

  const stop = () => {
    unsubscribe?.();
    unsubscribe = null;
    watchedId = null;
  };

  const handle = (id, snapshot) => {
    const saved = readSavedUser(storage);
    if (id !== watchedId || !isStudentUser(saved) || saved.id !== id) return;
    if (!snapshot.exists()) {
      // 인터넷이 끊겼을 때는 임시 자료에 문서가 없을 수 있으므로, 서버에서 확인한 경우에만 처리한다.
      if (snapshot.metadata?.fromCache) return;
      storage.removeItem(STORAGE_KEY);
      stop();
      onRemoved();
      return;
    }
    const latest = snapshot.data();
    const savedChanged = updateSavedUser(id, latest, storage);
    const { currentUser } = state;
    const stateChanged = isStudentUser(currentUser) && currentUser.id === id && copyLatest(currentUser, latest);
    if (savedChanged || stateChanged) onChanged();
  };

  const sync = () => {
    const saved = readSavedUser(storage);
    const id = isStudentUser(saved) ? saved.id : null;
    if (id === watchedId) return;
    stop();
    if (!id) return;
    watchedId = id;
    const unsubscribeNext = onSnapshot(
      doc(db, 'students', id),
      (snapshot) => handle(id, snapshot),
      (error) => {
        console.warn('학생 정보 변경을 확인하지 못했습니다:', error);
        // 다음 화면 이동 때 다시 연결한다.
        if (watchedId === id) stop();
      },
    );
    if (watchedId === id) unsubscribe = unsubscribeNext;
    else unsubscribeNext();
  };

  sync();
  return { sync, stop };
}
