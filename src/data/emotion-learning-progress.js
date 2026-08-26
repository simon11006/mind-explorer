// 감정 학습하기 완료 기록(순수). Firestore 접근은 클래식 래퍼(루트 emotion-learning-progress.js)에서.
// 설계: docs/superpowers/specs/2026-06-16-emotion-learning-quiz-design.md
import { emotionsAtLevel } from './emotion-catalog.js';
import { normalizeWordMap } from './emotion-word-progress.js';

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

/**
 * 단계별 미완료 명단. 학급이 3단계인데 1단계도 못 끝낸 학생이 섞여 있으면 "3단계 미완료"
 * 한 덩어리로는 누구를 어디부터 챙겨야 할지 알 수 없다(2026-08-25 요청).
 *
 * 학생마다 지금 배우고 있는 단계(= 통과한 다음 단계, 단 시작 단계 아래로는 안 내려감)를 구해
 * 그 단계 한 곳에만 넣는다. 순차 학습 규칙(EmotionLearning의 nextToLearn)과 같은 계산이라
 * 여기 명단이 곧 "그 학생이 지금 실제로 보고 있는 단계"다.
 *
 * students: [{ number, name }], docs: 학급 전체 진도 문서
 */
export function summarizeClassProgressByLevel(
  students, docs, { startLevel = 1, currentLevel, wordDocs = null } = {},
) {
  const roster = Array.isArray(students) ? students : [];
  const records = Array.isArray(docs) ? docs : [];
  const start = Math.max(1, parseInt(startLevel, 10) || 1);
  const current = Math.max(start, parseInt(currentLevel, 10) || start);

  // 단어 진도(emotionWordProgress)를 함께 주면 미완료 학생이 어디까지 왔는지 세어 붙인다.
  // 이름만 있는 명단은 "오늘 6개나 배운 학생"과 "한 개도 안 한 학생"을 똑같이 보여준다
  // (2026-08-26 문의: 학생 화면은 완료로 보이는데 교사 화면은 미완료).
  const wordsByNumber = new Map();
  for (const record of Array.isArray(wordDocs) ? wordDocs : []) {
    const key = String(record?.studentNumber ?? '');
    if (!key) continue;
    wordsByNumber.set(key, normalizeWordMap(record?.words));
  }
  const countLearned = (key, lvl) => {
    if (!wordsByNumber.has(key)) return { learnedCount: null, wordTotal: null };
    const words = wordsByNumber.get(key);
    const pool = emotionsAtLevel(lvl);
    return {
      learnedCount: pool.filter((emotion) => emotion.name in words).length,
      wordTotal: pool.length,
    };
  };

  // 학생별 통과 최고 단계.
  const passedByNumber = new Map();
  for (const record of records) {
    const key = String(record?.studentNumber ?? '');
    const lvl = parseInt(record?.level, 10);
    if (!key || !Number.isFinite(lvl)) continue;
    if (!passedByNumber.has(key) || lvl > passedByNumber.get(key)) passedByNumber.set(key, lvl);
  }

  const levels = [];
  for (let lvl = start; lvl <= current; lvl += 1) {
    levels.push({ level: lvl, pendingStudents: [], pendingCount: 0 });
  }
  const byLevel = new Map(levels.map((entry) => [entry.level, entry]));
  const done = [];

  for (const student of roster) {
    const key = String(student?.number ?? '');
    const entry = { number: key, name: student?.name || `${key}번` };
    const passed = passedByNumber.get(key) || 0;
    const learning = Math.max(passed + 1, start);
    if (learning > current) done.push(entry);
    else byLevel.get(learning)?.pendingStudents.push({ ...entry, ...countLearned(key, learning) });
  }

  const sortByNumber = (a, b) => (parseInt(a.number, 10) || 0) - (parseInt(b.number, 10) || 0);
  done.sort(sortByNumber);
  for (const entry of levels) {
    entry.pendingStudents.sort(sortByNumber);
    entry.pendingCount = entry.pendingStudents.length;
  }

  return {
    startLevel: start,
    currentLevel: current,
    total: roster.length,
    levels,
    doneStudents: done,
    doneCount: done.length,
    allDone: roster.length > 0 && done.length === roster.length,
  };
}
