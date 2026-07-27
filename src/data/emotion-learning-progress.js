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

/**
 * 학급 명단과 통과 기록을 대조해 "이 단계를 아직 못 끝낸 학생"을 가려낸다.
 * 교사가 다음 단계를 열기 전에 누구를 챙겨야 하는지 보려면 완료자보다 미완료자가 필요하다
 * (2026-07-27 요청). 완료 판정은 "그 단계 이상을 통과했는가"로 본다 — 이미 상위 단계를
 * 통과한 학생은 하위 단계도 마친 것이므로 미완료로 세지 않는다.
 *
 * students: [{ number, name }], docs: 학급 전체 진도 문서
 */
export function summarizeClassProgressWithRoster(students, docs, level) {
  const lvl = parseInt(level, 10);
  const roster = Array.isArray(students) ? students : [];
  const records = Array.isArray(docs) ? docs : [];

  const passedNumbers = new Set(
    records
      .filter((doc) => parseInt(doc.level, 10) >= lvl)
      .map((doc) => String(doc.studentNumber ?? '')),
  );

  const done = [];
  const pending = [];
  roster.forEach((student) => {
    const key = String(student?.number ?? '');
    const name = student?.name || `${key}번`;
    (passedNumbers.has(key) ? done : pending).push({ number: key, name });
  });

  const sortByNumber = (a, b) => (parseInt(a.number, 10) || 0) - (parseInt(b.number, 10) || 0);
  done.sort(sortByNumber);
  pending.sort(sortByNumber);

  return {
    level: lvl,
    total: roster.length,
    completed: done.length,
    completedStudents: done,
    pendingCount: pending.length,
    pendingStudents: pending,
    allDone: roster.length > 0 && pending.length === 0,
  };
}
