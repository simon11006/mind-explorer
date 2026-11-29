// 로그인한 학생의 번호·소속이 바뀌거나 학생이 삭제되면 열려 있는 화면에 바로 반영한다.
import { db, doc, onSnapshot } from './firebase.js';
import { AppState } from './app-classic.js';
import { startStudentSessionWatch } from '../data/student-session.js';

const watcher = startStudentSessionWatch({
  db,
  doc,
  onSnapshot,
  state: AppState,
  storage: window.localStorage,
  onChanged: () => window.dispatchEvent(new CustomEvent('maum:app-state-change', {
    detail: { reason: 'student-updated' },
  })),
  onRemoved: () => {
    window.alert('학생 정보를 찾을 수 없어 로그아웃합니다.\n선생님께 확인해주세요.');
    window.location.reload();
  },
});

window.addEventListener('maum:app-state-change', watcher.sync);
