// 감정 학습하기 완료 기록 Firestore 읽기/쓰기.
// 파일: src/ui/emotion-learning-progress-classic/emotion-learning-progress-classic.js (Phase P: emotion-learning-progress.js에서 이전, 로직 동일)
// Firestore 접근은 src/data/emotion-learning-progress-repository.js를 직접 사용.
import { db, doc, collection, query, where, getDocs, setDoc } from '../../app/firebase.js';
import {
  saveEmotionLearningProgressRecord,
  fetchStudentEmotionLearningProgress,
  fetchClassEmotionLearningProgress,
} from '../../data/emotion-learning-progress-repository.js';

function firestoreDeps() {
  return { db, doc, collection, query, where, getDocs, setDoc };
}

// 통과(>=80%) 시 1건 저장(merge). 실패 시 graceful(경고만).
async function saveEmotionLearningProgress(args) {
  try {
    await saveEmotionLearningProgressRecord(args, firestoreDeps());
    return true;
  } catch (e) {
    console.warn('감정 학습 기록 저장 실패:', e);
    return false;
  }
}
window.saveEmotionLearningProgress = saveEmotionLearningProgress;

// 한 학생의 전 단계 기록(학생 본인 화면: 통과 단계 표시).
async function getStudentEmotionLearningProgress(school, grade, cls, number) {
  try {
    return await fetchStudentEmotionLearningProgress(
      { school, grade, class: cls, number },
      firestoreDeps()
    );
  } catch (e) {
    console.warn('학생 감정 학습 기록 조회 실패:', e);
    return [];
  }
}
window.getStudentEmotionLearningProgress = getStudentEmotionLearningProgress;

// 학급 전체 기록(교사 화면: 학급 요약/학생 상세).
async function getClassEmotionLearningProgress(school, grade, cls) {
  try {
    return await fetchClassEmotionLearningProgress(
      { school, grade, class: cls },
      firestoreDeps()
    );
  } catch (e) {
    console.warn('학급 감정 학습 기록 조회 실패:', e);
    return [];
  }
}
window.getClassEmotionLearningProgress = getClassEmotionLearningProgress;
