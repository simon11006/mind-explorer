// 사전·사후 분석: 지정한 기준 월에 자료가 없어도 가장 가까운 달로 비교하도록 자료별 실제 측정 월을 정한다.
// 모두 순수 함수. 검사마다 실시한 달이 다르므로 자료별로 따로 정하고, 화면·보고서에 그 달을 표기한다.
import { getStudentKey } from './growth-trend-stats.js';
import { canonicalStudentKey, getTestRecordDate, latestByStudent } from './research-analysis.js';
import { extractStudentNumberFromId } from './relationship-helpers.js';

/** 대응 검정이 가능한 최소 인원(pairedNumericResult와 같은 기준). 이만큼 비교되는 달을 먼저 고른다. */
export const PREFERRED_PAIRED_N = 3;
/** 감정 기록은 한 달에 이만큼은 남겨야 그 달의 값으로 본다(calcStudentLevelStats의 pairedEligible과 같은 기준). */
export const MIN_EMOTION_RECORDS = 2;

function monthIndex(month) {
  const [y, m] = month.split('-').map(Number);
  return y * 12 + m;
}

function groupKeysByMonth(entries, preMonth, postMonth) {
  const byMonth = new Map();
  for (const { key, month } of entries) {
    if (!key || !month || month < preMonth || month > postMonth) continue;
    if (!byMonth.has(month)) byMonth.set(month, new Set());
    byMonth.get(month).add(key);
  }
  return byMonth;
}

/*
 * entries: [{ key: 학생, month: 'YYYY-MM' }] → { preMonth, postMonth, keys: 두 달 모두 자료가 있는 학생 } | null
 * 기준 기간 안에서 기준 월과의 간격(사전은 이후로, 사후는 이전으로)의 합이 가장 작은 두 달을 고른다.
 * 일부 학생만 검사한 달 때문에 학급 대부분이 빠지지 않도록 PREFERRED_PAIRED_N명 이상 비교되는 달을 우선한다.
 */
export function resolveMeasurementPair(entries, { preMonth, postMonth, minStudents = 1 }) {
  if (!preMonth || !postMonth) return null;
  const byMonth = groupKeysByMonth(entries, preMonth, postMonth);
  const months = [...byMonth.keys()].sort();
  const candidates = [];
  months.forEach((pre, i) => {
    months.slice(i + 1).forEach((post) => {
      const keys = new Set([...byMonth.get(pre)].filter((key) => byMonth.get(post).has(key)));
      if (keys.size < minStudents) return;
      const preGap = monthIndex(pre) - monthIndex(preMonth);
      const postGap = monthIndex(postMonth) - monthIndex(post);
      candidates.push({ preMonth: pre, postMonth: post, keys, preGap, gap: preGap + postGap });
    });
  });
  const preferred = candidates.filter((c) => c.keys.size >= PREFERRED_PAIRED_N);
  const [best] = (preferred.length ? preferred : candidates)
    .sort((a, b) => a.gap - b.gap || b.keys.size - a.keys.size || a.preGap - b.preGap);
  return best ? { preMonth: best.preMonth, postMonth: best.postMonth, keys: best.keys } : null;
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

function emotionEntries(emotionData, getMonthFromDate) {
  const counts = new Map();
  for (const record of emotionData) {
    const key = getStudentKey(record);
    const month = getMonthFromDate(record.date);
    const id = `${month}|${key}`;
    const entry = counts.get(id) || { key, month, count: 0 };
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
 * 반환: [{ id, label, preMonth, postMonth, keys, comparable }]
 * comparable: 두 달 모두 자료가 있는 학생이 있는지. 없으면 preMonth/postMonth는 자료가 있는 첫 달·마지막 달
 * (한 시점만 참여한 학생까지 포함하는 분석용)이고, 자료가 있는 달이 둘이 안 되면 null이다.
 */
export function buildMeasurementPlan({
  emotionData = [], personalityTests = [], relationshipData = [], sctTests = [], htpTests = [],
  students = [], preMonth, postMonth, getMonthFromDate,
}) {
  const testEntries = (records) => records.map((record) => ({
    key: testStudentKey(record, students),
    month: getMonthFromDate(getTestRecordDate(record)),
  }));
  // 관계망(buildNetworkModel)은 현재 명단의 학생만 구성원으로 센다 — 비교 인원도 같은 기준으로 맞춘다.
  const rosterKeys = new Set(students.map((student) => canonicalStudentKey(student, students)));
  const relationshipRecords = relationshipData
    .map((record) => ({ key: relationshipStudentKey(record, students), month: record.month }))
    .filter(({ key }) => rosterKeys.has(key));
  const sources = [
    { id: 'emotion', label: '감정 기록', entries: emotionEntries(emotionData, getMonthFromDate) },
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
    const pair = resolveMeasurementPair(entries, { preMonth, postMonth, minStudents });
    if (pair) return { id, label, ...pair, comparable: true };
    const months = preMonth && postMonth ? [...groupKeysByMonth(entries, preMonth, postMonth).keys()].sort() : [];
    const enough = months.length >= 2;
    return {
      id, label, keys: new Set(), comparable: false,
      preMonth: enough ? months[0] : null,
      postMonth: enough ? months[months.length - 1] : null,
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
