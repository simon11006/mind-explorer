import { computeLevelInfo, XP_RULES } from './student-xp.js';
import { totalBadgeXp } from './badge-catalog.js';
import { getCollection } from './collections.js';
import { firestoreToYM } from './dates.js';

const TEST_SOURCES = ['sct', 'htp', 'pitr', 'kfd', 'personality', 'relationship'];
const VALID_SCOPES = new Set(['class', 'grade', 'school']);

/*
 * "이달의 순위"(month = 'YYYY-MM')를 지원하기 위한 월별 필터.
 * month가 없으면(null/undefined) 누적 순위와 동일하게 전부 통과시킨다.
 * 각 출처 컬렉션의 날짜 필드 위치가 제각각이라(collections.js 주석 참고) 항목마다
 * getYm을 따로 받는다 — 검사류는 collections.js의 어댑터를, 그 외는 아래에서 인라인으로 준다.
 */
function filterByMonth(records, getYm, month) {
  if (!month) return records || [];
  return (records || []).filter((record) => getYm(record) === month);
}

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

/*
 * 고민글 하나에 이번 달 댓글과 지난달 댓글이 함께 달릴 수 있어(게시물은 지난달, 댓글은
 * 이번 달), 게시물 배열 자체를 미리 걸러내면 안 된다 — 항목마다 자기 날짜로 판정한다.
 */
function worryXpByStudent(target, roster, worryPosts, dailyActivities, month) {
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
  const postGetYm = getCollection('worry').getYM;
  const inMonth = (ym) => !month || ym === month;

  for (const post of worryPosts || []) {
    if (inMonth(postGetYm(post))) addStudentXp(target, resolveKey(post), XP_RULES.worryPost);
    for (const comment of post?.comments || []) {
      if (comment?.isTeacher) continue;
      if (!inMonth(firestoreToYM(comment?.date))) continue;
      const commentKey = resolveKey(comment);
      addStudentXp(target, commentKey, XP_RULES.worryComment);
      if (comment?.liked === true) addStudentXp(target, commentKey, XP_RULES.worryCommentSelected);
    }
  }
  for (const activity of dailyActivities || []) {
    if (activity?.activity !== 'worryVisit') continue;
    if (!inMonth(firestoreToYM(activity?.date))) continue;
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

// month: 'YYYY-MM'을 주면 그 달에 일어난 활동만 집계한다("이달의 순위"). 생략하면 누적.
export function buildExplorerRanking(students = [], sources = {}, identity = {}, requestedScope = 'class', month = null) {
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
  addCounts(
    xpByStudent,
    countByStudent(filterByMonth(sources.emotions, getCollection('emotion').getYM, month), identity, scope),
    XP_RULES.emotionRecord,
  );
  for (const key of TEST_SOURCES) {
    const base = key === 'pitr'
      ? (sources[key] || []).filter((record) => record?.drawing?.pitr || record?.drawings?.pitr)
      : key === 'kfd'
        ? (sources[key] || []).filter((record) => record?.drawing)
        : sources[key];
    const valid = filterByMonth(base, getCollection(key).getYM, month);
    addCounts(xpByStudent, countByStudent(valid, identity, scope), XP_RULES.testComplete);
  }
  worryXpByStudent(xpByStudent, roster, sources.worry, sources.dailyActivities, month);
  addCounts(
    xpByStudent,
    countByStudent(
      filterByMonth(
        (sources.learning || []).filter((record) => record?.passed === true),
        (record) => firestoreToYM(record?.completedAt || record?.updatedAt),
        month,
      ),
      identity, scope,
    ),
    XP_RULES.learningLevelPassed,
  );
  addCounts(
    xpByStudent,
    countByStudent(sources.words, identity, scope, (record) => {
      const learnedYmds = Object.values(record?.words || {}).filter((ymd) => typeof ymd === 'string');
      if (!month) return learnedYmds.length;
      return learnedYmds.filter((ymd) => ymd.substring(0, 7) === month).length;
    }),
    XP_RULES.learnedWord,
  );
  // 성장 카드는 난이도별로 경험치가 달라(badge-catalog.js) 개수 × 정액을 쓸 수 없다.
  // countByStudent의 값 추출 함수로 카드별 합계를 뽑고 배수를 1로 둬서,
  // 학생 본인 화면(computeStudentXp)과 학급 랭킹이 같은 값을 내게 한다.
  addCounts(
    xpByStudent,
    countByStudent(sources.badges, identity, scope, (record) => {
      const list = Array.isArray(record?.badges) ? record.badges : [];
      const inScope = month
        ? list.filter((badge) => firestoreToYM(badge?.earned) === month)
        : list;
      return totalBadgeXp(inScope);
    }),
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

// "이달의 순위" — 반 안에서만 비교한다(학년/학교 전체까지 월별로 쪼개면 탭이 8개가 되어
// 오히려 못 쓰게 된다는 판단, 2026-08-26). 반 규모라 순위표를 자르지 않고 전체를 보여준다.
export function buildMonthlyClassRanking(students = [], sources = {}, identity = {}, month) {
  return buildExplorerRanking(students, sources, identity, 'class', month);
}
