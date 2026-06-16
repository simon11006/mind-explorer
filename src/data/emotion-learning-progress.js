// 감정 학습하기 완료 기록(순수). Firestore 접근은 클래식 래퍼(루트 emotion-learning-progress.js)에서.
// 설계: docs/superpowers/specs/2026-06-16-emotion-learning-quiz-design.md

const san = (v) => String(v == null ? '' : v).replace(/[^a-zA-Z0-9가-힣]/g, '');

// 문서 id: 학교_학년_반_번호_L단계 (classSettingsDocId와 동일한 정규화).
export function progressDocId(school, grade, cls, number, level) {
  return `${san(school)}_${san(grade)}_${san(cls)}_${san(number)}_L${parseInt(level, 10)}`;
}

// 통과 기록 payload. passed는 통과한 것만 저장하므로 항상 true.
export function buildProgressPayload({ school, grade, class: cls, number, name, level, quizTotal, quizCorrect, now }) {
  const ts = now || new Date().toISOString();
  return {
    school, grade, class: cls,
    studentNumber: number,
    studentName: name,
    level: parseInt(level, 10),
    quizTotal, quizCorrect,
    passed: true,
    completedAt: ts,
    updatedAt: ts,
  };
}

// 학급 문서들 중 해당 단계 완료자 수 + 이름.
export function summarizeClassProgress(docs, level) {
  const lvl = parseInt(level, 10);
  const done = (docs || []).filter((d) => parseInt(d.level, 10) === lvl);
  return { completed: done.length, names: done.map((d) => d.studentName) };
}

// 한 학생의 문서들 중 통과한 최고 단계와 그 점수(없으면 null).
export function bestCompletedLevel(docs) {
  let best = null;
  for (const d of docs || []) {
    const lvl = parseInt(d.level, 10);
    if (best === null || lvl > best.level) {
      best = { level: lvl, quizCorrect: d.quizCorrect, quizTotal: d.quizTotal };
    }
  }
  return best;
}
