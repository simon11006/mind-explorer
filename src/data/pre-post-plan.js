// 사전·사후 분석: 지정한 기준 월에 자료가 없어도 가장 가까운 달로 비교하도록 자료별 실제 측정 월을 정한다.
// 모두 순수 함수. 검사마다 실시한 달이 다르므로 자료별로 따로 정하고, 화면·보고서에 그 달을 표기한다.
import { getStudentKey } from './growth-trend-stats.js';
import { canonicalStudentKey, getTestRecordDate, latestByStudent } from './research-analysis.js';
import { extractStudentNumberFromId } from './relationship-helpers.js';

/** 전체 학생(현재 명단)의 이 비율(%) 이상이 참여한 달을 먼저 고른다. */
export const PREFERRED_PARTICIPATION_PERCENT = 80;
/** 감정 기록은 한 달에 이만큼은 남겨야 그 달의 값으로 본다(calcStudentLevelStats의 pairedEligible과 같은 기준). */
export const MIN_EMOTION_RECORDS = 2;

function monthIndex(month) {
  const [y, m] = month.split('-').map(Number);
  return y * 12 + m;
}

/** 그 달 참여 인원이 전체 학생(현재 명단)의 80% 이상인지. */
export function meetsParticipation(count, totalStudents) {
  return totalStudents > 0 && count * 100 >= totalStudents * PREFERRED_PARTICIPATION_PERCENT;
}

// 달마다 자료가 있는 학생(keys)과, 그중 현재 명단에 있는 학생(participants: 참여율 계산용)을 모은다.
function groupByMonth(entries, { preMonth, postMonth, rosterKeys }) {
  const byMonth = new Map();
  for (const { key, month, rosterKey = key } of entries) {
    if (!key || !month || month < preMonth || month > postMonth) continue;
    if (!byMonth.has(month)) byMonth.set(month, { keys: new Set(), participants: new Set() });
    byMonth.get(month).keys.add(key);
    if (rosterKeys.has(rosterKey)) byMonth.get(month).participants.add(rosterKey);
  }
  return byMonth;
}

/*
 * entries: [{ key: 학생, month: 'YYYY-MM', rosterKey?: 명단 대조용 키(없으면 key) }]
 * → { preMonth, postMonth, preCount, postCount(명단 학생 중 참여 인원), keys: 두 달 모두 자료가 있는 학생 } | null
 *
 * 고르는 순서: ① 전체 학생의 80% 이상이 참여한 달이 두 시점 모두인 조합 → 한 시점만인 조합 → 없는 조합,
 * ② 그 안에서 기준 월과의 간격(사전은 이후로, 사후는 이전으로)의 합이 가장 작은 조합.
 */
export function resolveMeasurementPair(entries, { preMonth, postMonth, minStudents = 1, rosterKeys = new Set() }) {
  if (!preMonth || !postMonth) return null;
  const byMonth = groupByMonth(entries, { preMonth, postMonth, rosterKeys });
  const months = [...byMonth.keys()].sort();
  const candidates = [];
  months.forEach((pre, i) => {
    months.slice(i + 1).forEach((post) => {
      const keys = new Set([...byMonth.get(pre).keys].filter((key) => byMonth.get(post).keys.has(key)));
      if (keys.size < minStudents) return;
      const preCount = byMonth.get(pre).participants.size;
      const postCount = byMonth.get(post).participants.size;
      const preGap = monthIndex(pre) - monthIndex(preMonth);
      candidates.push({
        pair: { preMonth: pre, postMonth: post, preCount, postCount, keys },
        wellAttended: [preCount, postCount].filter((count) => meetsParticipation(count, rosterKeys.size)).length,
        preGap,
        gap: preGap + monthIndex(postMonth) - monthIndex(post),
      });
    });
  });
  candidates.sort((a, b) => b.wellAttended - a.wellAttended
    || a.gap - b.gap
    || b.pair.keys.size - a.pair.keys.size
    || a.preGap - b.preGap);
  return candidates[0]?.pair || null;
}

// 번호가 없는 문서는 studentId('학교_학년_반_번호')에서 번호를 찾는다. 학생을 알 수 없으면 null.
function testStudentKey(record, students) {
  const key = canonicalStudentKey(record, students);
  if (!key.endsWith('-')) return key;
  const number = extractStudentNumberFromId(record?.studentId || '');
  return number ? `${key}${number}` : record?.studentId || null;
}

function relationshipStudentKey(record, students) {
  return record?.choices ? testStudentKey(record, students) : null;
}

function emotionEntries(emotionData, students, getMonthFromDate) {
  const counts = new Map();
  for (const record of emotionData) {
    const key = getStudentKey(record);
    const month = getMonthFromDate(record.date);
    const id = `${month}|${key}`;
    const entry = counts.get(id) || { key, month, rosterKey: testStudentKey(record, students), count: 0 };
    entry.count += 1;
    counts.set(id, entry);
  }
  return [...counts.values()].filter((entry) => entry.count >= MIN_EMOTION_RECORDS);
}

function hasScore(record) {
  return Object.values(record?.scores || {})
    .some((value) => value !== null && value !== '' && Number.isFinite(Number(value)));
}

/*
 * 반환: [{ id, label, preMonth, postMonth, preCount, postCount, totalStudents, keys, comparable }]
 * comparable: 두 달 모두 자료가 있는 학생이 있는지. 없어도 자료가 있는 달이 둘 이상이면 같은 기준으로 달을 정한다
 * (한 시점만 참여한 학생까지 포함하는 분석용). 자료가 있는 달이 둘이 안 되면 preMonth/postMonth는 null이다.
 */
export function buildMeasurementPlan({
  emotionData = [], personalityTests = [], relationshipData = [], sctTests = [], htpTests = [],
  students = [], preMonth, postMonth, getMonthFromDate,
}) {
  const testEntries = (records) => records.map((record) => ({
    key: testStudentKey(record, students),
    month: getMonthFromDate(getTestRecordDate(record)),
  }));
  const rosterKeys = new Set(
    students.map((student) => testStudentKey({ ...student, studentId: student.id }, students)).filter(Boolean),
  );
  // 관계망(buildNetworkModel)은 현재 명단의 학생만 구성원으로 센다 — 비교 인원도 같은 기준으로 맞춘다.
  const relationshipRecords = relationshipData
    .map((record) => ({ key: relationshipStudentKey(record, students), month: record.month }))
    .filter(({ key }) => rosterKeys.has(key));
  const sources = [
    { id: 'emotion', label: '감정 기록', entries: emotionEntries(emotionData, students, getMonthFromDate) },
    { id: 'personality', label: '성격돋보기', entries: testEntries(personalityTests.filter(hasScore)) },
    {
      id: 'relationship',
      label: '교우관계',
      minStudents: 2, // 관계망은 서로 고를 수 있는 두 명 이상이 있어야 비교할 수 있다.
      entries: relationshipRecords,
    },
    { id: 'sct', label: '생각 탐험수첩(SCT)', entries: testEntries(sctTests) },
    { id: 'htp', label: '마음 그림여행(HTP)', entries: testEntries(htpTests) },
  ];

  return sources.map(({ id, label, entries, minStudents }) => {
    const base = { id, label, totalStudents: rosterKeys.size };
    const options = { preMonth, postMonth, rosterKeys };
    const pair = resolveMeasurementPair(entries, { ...options, minStudents });
    if (pair) return { ...base, ...pair, comparable: true };
    const groupOnly = resolveMeasurementPair(entries, { ...options, minStudents: 0 });
    return {
      ...base, preMonth: null, postMonth: null, preCount: 0, postCount: 0, keys: new Set(),
      ...groupOnly, comparable: false,
    };
  });
}

/** 비교 대상 학생의 두 달 검사 기록만 남긴다. 같은 달에 여러 번 했으면 마지막 기록을 쓴다. */
export function pairedTestRecords(records, item, students, getMonthFromDate) {
  const own = records.filter((record) => item.keys.has(testStudentKey(record, students)));
  return [item.preMonth, item.postMonth]
    .flatMap((month) => [...latestByStudent(own, month, students, getMonthFromDate).values()]);
}

export function pairedRelationshipRecords(records, item, students) {
  return records.filter((record) => (record.month === item.preMonth || record.month === item.postMonth)
    && item.keys.has(relationshipStudentKey(record, students)));
}
