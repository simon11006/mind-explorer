import { computeLevelInfo, XP_RULES } from './student-xp.js';

const TEST_SOURCES = ['sct', 'htp', 'pitr', 'kfd', 'personality', 'relationship'];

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

function belongsToClass(record, identity) {
  const item = identityOf(record);
  return same(item.school, identity.school)
    && same(item.grade, identity.grade)
    && same(item.class, identity.class)
    && item.number != null;
}

function countByStudent(records, identity, valueOf = () => 1) {
  const counts = new Map();
  for (const record of records || []) {
    if (!belongsToClass(record, identity)) continue;
    const number = String(identityOf(record).number);
    counts.set(number, (counts.get(number) || 0) + valueOf(record));
  }
  return counts;
}

function addCounts(target, counts, multiplier) {
  for (const [number, count] of counts) {
    target.set(number, (target.get(number) || 0) + count * multiplier);
  }
}

export function buildClassExplorerRanking(students = [], sources = {}, identity = {}) {
  const roster = new Map();
  for (const student of students) {
    if (!belongsToClass(student, identity)) continue;
    const number = String(identityOf(student).number);
    if (!roster.has(number)) {
      roster.set(number, {
        number,
        name: student.name || student.studentName || `${number}번 학생`,
      });
    }
  }

  const xpByStudent = new Map([...roster.keys()].map((number) => [number, 0]));
  addCounts(xpByStudent, countByStudent(sources.emotions, identity), XP_RULES.emotionRecord);
  for (const key of TEST_SOURCES) {
    const valid = key === 'pitr'
      ? (sources[key] || []).filter((record) => record?.drawing?.pitr || record?.drawings?.pitr)
      : key === 'kfd'
        ? (sources[key] || []).filter((record) => record?.drawing)
        : sources[key];
    addCounts(xpByStudent, countByStudent(valid, identity), XP_RULES.testComplete);
  }
  addCounts(xpByStudent, countByStudent(sources.worry, identity), XP_RULES.worryPost);
  addCounts(
    xpByStudent,
    countByStudent((sources.learning || []).filter((record) => record?.passed === true), identity),
    XP_RULES.learningLevelPassed,
  );
  addCounts(
    xpByStudent,
    countByStudent(sources.words, identity, (record) => Object.keys(record?.words || {}).length),
    XP_RULES.learnedWord,
  );
  addCounts(
    xpByStudent,
    countByStudent(sources.badges, identity, (record) => Array.isArray(record?.badges) ? record.badges.length : 0),
    XP_RULES.badge,
  );

  const sorted = [...roster.values()]
    .map((student) => {
      const totalXp = xpByStudent.get(student.number) || 0;
      return { ...student, totalXp, levelInfo: computeLevelInfo(totalXp) };
    })
    .sort((a, b) => b.totalXp - a.totalXp || Number(a.number) - Number(b.number));

  let previousXp = null;
  let previousRank = 0;
  return sorted.map((student, index) => {
    const rank = previousXp === student.totalXp ? previousRank : index + 1;
    previousXp = student.totalXp;
    previousRank = rank;
    return { ...student, rank };
  });
}
