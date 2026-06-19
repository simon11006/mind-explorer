// 감정 학습하기 완료 기록 Firestore 읽기/쓰기 (클래식 스크립트).
// 순수 로직은 window.MaumData(progressDocId/buildProgressPayload/summarize/best)에서,
// Firestore 접근은 window.doc/getDoc/getDocs/setDoc/query/where(클래식 노출)로.
// 컬렉션: emotionLearningProgress. 학생=자기 학급 쓰기, 교사=자기 학급 읽기(보안 규칙 필요).

(function () {
  'use strict';

  function firestoreDeps() {
    return {
      db: window.db,
      doc: window.doc,
      collection: window.collection,
      query: window.query,
      where: window.where,
      getDocs: window.getDocs,
      setDoc: window.setDoc
    };
  }

  // 통과(>=80%) 시 1건 저장(merge). 실패 시 graceful(경고만).
  async function saveEmotionLearningProgress(args) {
    var md = window.MaumData;
    try {
      if (md && typeof md.saveEmotionLearningProgressRecord === 'function') {
        await md.saveEmotionLearningProgressRecord(args, firestoreDeps());
      } else {
        var payload = md.buildProgressPayload(args);
        var id = md.progressDocId(args.school, args.grade, args.class, args.number, args.level);
        var ref = window.doc(window.db, 'emotionLearningProgress', id);
        await window.setDoc(ref, payload, { merge: true });
      }
      return true;
    } catch (e) {
      console.warn('감정 학습 기록 저장 실패:', e);
      return false;
    }
  }
  window.saveEmotionLearningProgress = saveEmotionLearningProgress;

  // 한 학생의 전 단계 기록(학생 본인 화면: 통과 단계 표시).
  async function getStudentEmotionLearningProgress(school, grade, cls, number) {
    var md = window.MaumData;
    try {
      if (md && typeof md.fetchStudentEmotionLearningProgress === 'function') {
        return await md.fetchStudentEmotionLearningProgress({
          school: school,
          grade: grade,
          class: cls,
          number: number
        }, firestoreDeps());
      }
      return [];
    } catch (e) {
      console.warn('학생 감정 학습 기록 조회 실패:', e);
      return [];
    }
  }
  window.getStudentEmotionLearningProgress = getStudentEmotionLearningProgress;

  // 학급 전체 기록(교사 화면: 학급 요약/학생 상세).
  async function getClassEmotionLearningProgress(school, grade, cls) {
    var md = window.MaumData;
    try {
      if (md && typeof md.fetchClassEmotionLearningProgress === 'function') {
        return await md.fetchClassEmotionLearningProgress({
          school: school,
          grade: grade,
          class: cls
        }, firestoreDeps());
      }
      return [];
    } catch (e) {
      console.warn('학급 감정 학습 기록 조회 실패:', e);
      return [];
    }
  }
  window.getClassEmotionLearningProgress = getClassEmotionLearningProgress;
})();
