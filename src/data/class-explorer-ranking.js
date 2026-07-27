import { computeLevelInfo, XP_RULES } from './student-xp.js';
import { totalBadgeXp } from './badge-catalog.js';

const TEST_SOURCES = ['sct', 'htp', 'pitr', 'kfd', 'personality', 'relationship'];
const VALID_SCOPES = new Set(['class', 'grade', 'school']);

function same(value, expected) {
  return String(value ?? '') === String(expected ?? '');
}

function identityOf(record = {}) {
  const nested = record.student || record.studentInfo || {};
  return {
    school: record.school ?? nested.school,
    grade: record.grade ?? nested.grade,
    class: record.class ?? nested.class,
    number: record.studentNumber ?? record.number ?? nested.studentNumber ?? nested.number,
  };
}

function studentKey(identity) {
  return [identity.school, identity.grade, identity.class, identity.number]
    .map((value) => String(value ?? ''))
    .join('|');
}

function belongsToScope(record, identity, scope) {
  const item = identityOf(record);
  if (item.number == null || !same(item.school, identity.school)) return false;
  if (scope === 'school') return true;
  if (!same(item.grade, identity.grade)) return false;
  return scope === 'grade' || same(item.class, identity.class);
}

function countByStudent(records, identity, scope, valueOf = () => 1) {
  const counts = new Map();
  for (const record of records || []) {
    if (!belongsToScope(record, identity, scope)) continue;
    const key = studentKey(identityOf(record));
    counts.set(key, (counts.get(key) || 0) + valueOf(record));
  }
  return counts;
}

function addCounts(target, counts, multiplier) {
  for (const [key, count] of counts) {
    if (!target.has(key)) continue;
    target.set(key, target.get(key) + count * multiplier);
  }
}

function addStudentXp(target, key, points) {
  if (!key || !target.has(key)) return;
  target.set(key, target.get(key) + points);
}

function worryXpByStudent(target, roster, worryPosts, dailyActivities) {
  const keyByActor = new Map(
    [...roster.values()]
      .filter((student) => student.actorId)
      .map((student) => [student.actorId, student.key]),
  );
  const resolveKey = (record = {}) => {
    const actorId = String(record.authorId ?? record.studentId ?? '');
    if (actorId && keyByActor.has(actorId)) return keyByActor.get(actorId);
    const key = studentKey(identityOf(record));
    return roster.has(key) ? key : '';
  };

  for (const post of worryPosts || []) {
    addStudentXp(target, resolveKey(post), XP_RULES.worryPost);
    for (const comment of post?.comments || []) {
      if (comment?.isTeacher) continue;
      const commentKey = resolveKey(comment);
      addStudentXp(target, commentKey, XP_RULES.worryComment);
      if (comment?.liked === true) addStudentXp(target, commentKey, XP_RULES.worryCommentSelected);
    }
  }
  for (const activity of dailyActivities || []) {
    if (activity?.activity !== 'worryVisit') continue;
    addStudentXp(target, resolveKey(activity), XP_RULES.worryVisit);
  }
}

function compareRosterOrder(a, b) {
  for (const field of ['grade', 'class', 'number']) {
    const result = String(a[field] ?? '').localeCompare(String(b[field] ?? ''), 'ko', { numeric: true });
    if (result !== 0) return result;
  }
  return String(a.name ?? '').localeCompare(String(b.name ?? ''), 'ko');
}

export function buildExplorerRanking(students = [], sources = {}, identity = {}, requestedScope = 'class') {
  const scope = VALID_SCOPES.has(requestedScope) ? requestedScope : 'class';
  const roster = new Map();
  for (const student of students) {
    if (!belongsToScope(student, identity, scope)) continue;
    const item = identityOf(student);
    const key = studentKey(item);
    if (!roster.has(key)) {
      roster.set(key, {
        key,
        school: item.school,
        grade: String(item.grade ?? ''),
        class: String(item.class ?? ''),
        number: String(item.number),
        name: student.name || student.studentName || `${item.number}번 학생`,
        actorId: String(student.id ?? student.studentId ?? ''),
      });
    }
  }

  const xpByStudent = new Map([...roster.keys()].map((key) => [key, 0]));
  addCounts(xpByStudent, countByStudent(sources.emotions, identity, scope), XP_RULES.emotionRecord);
  for (const key of TEST_SOURCES) {
    const valid = key === 'pitr'
      ? (sources[key] || []).filter((record) => record?.drawing?.pitr || record?.drawings?.pitr)
      : key === 'kfd'
        ? (sources[key] || []).filter((record) => record?.drawing)
        : sources[key];
    addCounts(xpByStudent, countByStudent(valid, identity, scope), XP_RULES.testComplete);
  }
  worryXpByStudent(xpByStudent, roster, sources.worry, sources.dailyActivities);
  addCounts(
    xpByStudent,
    countByStudent((sources.learning || []).filter((record) => record?.passed === true), identity, scope),
    XP_RULES.learningLevelPassed,
  );
  addCounts(
    xpByStudent,
    countByStudent(sources.words, identity, scope, (record) => Object.keys(record?.words || {}).length),
    XP_RULES.learnedWord,
  );
  // 성장 카드는 난이도별로 경험치가 달라(badge-catalog.js) 개수 × 정액을 쓸 수 없다.
  // countByStudent의 값 추출 함수로 카드별 합계를 뽑고 배수를 1로 둬서,
  // 학생 본인 화면(computeStudentXp)과 학급 랭킹이 같은 값을 내게 한다.
  addCounts(
    xpByStudent,
    countByStudent(
      sources.badges, identity, scope,
      (record) => totalBadgeXp(Array.isArray(record?.badges) ? record.badges : []),
    ),
    1,
  );

  const sorted = [...roster.values()]
    .map((student) => {
      const totalXp = xpByStudent.get(student.key) || 0;
      return { ...student, totalXp, levelInfo: computeLevelInfo(totalXp) };
    })
    .sort((a, b) => b.totalXp - a.totalXp || compareRosterOrder(a, b));

  let previousXp = null;
  let previousRank = 0;
  return sorted.map((student, index) => {
    const rank = previousXp === student.totalXp ? previousRank : index + 1;
    previousXp = student.totalXp;
    previousRank = rank;
    return { ...student, rank };
  });
}

export function buildExplorerRankings(students = [], sources = {}, identity = {}) {
  return {
    class: buildExplorerRanking(students, sources, identity, 'class'),
    grade: buildExplorerRanking(students, sources, identity, 'grade'),
    school: buildExplorerRanking(students, sources, identity, 'school'),
  };
}

export function buildClassExplorerRanking(students = [], sources = {}, identity = {}) {
  return buildExplorerRanking(students, sources, identity, 'class');
}
