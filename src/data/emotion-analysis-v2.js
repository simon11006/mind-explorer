import { EMOTION_CATALOG } from './emotion-catalog.js';

export const EMOTION_QUADRANTS = [
  { id: 'comfortableHigh', label: '편안&에너지↑', shortLabel: '편안↑', color: '#238f89' },
  { id: 'comfortableLow', label: '편안&에너지↓', shortLabel: '편안↓', color: '#83bdb6' },
  { id: 'uncomfortableHigh', label: '불편&에너지↑', shortLabel: '불편↑', color: '#d9685f' },
  { id: 'uncomfortableLow', label: '불편&에너지↓', shortLabel: '불편↓', color: '#b87891' },
];

const CATALOG_BY_NAME = new Map(EMOTION_CATALOG.map((emotion) => [emotion.name, emotion]));
const QUADRANT_BY_ID = Object.fromEntries(EMOTION_QUADRANTS.map((quadrant) => [quadrant.id, quadrant]));

function round(value, digits = 1) {
  const factor = 10 ** digits;
  return Math.round((Number(value) || 0) * factor) / factor;
}

function toDate(value) {
  if (!value) return null;
  if (typeof value?.toDate === 'function') return value.toDate();
  const parsed = new Date(String(value).slice(0, 10) + 'T00:00:00');
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toYMD(value) {
  const date = value instanceof Date ? value : toDate(value);
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function koreanDateLabel(value) {
  const date = value instanceof Date ? value : toDate(value);
  return date ? `${date.getMonth() + 1}월 ${date.getDate()}일` : '';
}

function addDays(value, days) {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date;
}

function weekStart(value) {
  const date = new Date(value);
  const day = date.getDay();
  date.setDate(date.getDate() - (day === 0 ? 6 : day - 1));
  date.setHours(0, 0, 0, 0);
  return date;
}

function emptyCounts() {
  return Object.fromEntries(EMOTION_QUADRANTS.map(({ id }) => [id, 0]));
}

function ratesFromCounts(counts) {
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return Object.fromEntries(EMOTION_QUADRANTS.map(({ id }) => [id, total ? round((counts[id] / total) * 100) : 0]));
}

function recordDate(record) {
  return toDate(record.date || record.dateTime || record.createdAt);
}

function recordStudentNumber(record) {
  return String(record.studentNumber ?? record.number ?? '');
}

function studentNumber(student) {
  return String(student.number ?? student.studentNumber ?? '');
}

export function emotionQuadrant(emotionName) {
  const emotion = CATALOG_BY_NAME.get(emotionName);
  if (!emotion) return null;
  const comfort = Number(emotion.valence) > 0 ? 'comfortable' : 'uncomfortable';
  const energy = Number(emotion.energy) > 0 ? 'High' : 'Low';
  return `${comfort}${energy}`;
}

export function classifyEmotionRecord(record) {
  const quadrant = emotionQuadrant(record?.emotion);
  if (!quadrant) return null;
  return { ...record, quadrant, emotionMeta: CATALOG_BY_NAME.get(record.emotion) };
}

export function buildEmotionDateRange(periodWeeks = 8, end = new Date()) {
  const endDate = new Date(end);
  endDate.setHours(23, 59, 59, 999);
  const startDate = addDays(endDate, -(Math.max(2, Number(periodWeeks) || 8) * 7 - 1));
  startDate.setHours(0, 0, 0, 0);
  return { startDate, endDate, startYMD: toYMD(startDate), endYMD: toYMD(endDate) };
}

export function buildCompleteEmotionDateRange(records, end = new Date()) {
  const endDate = new Date(end);
  endDate.setHours(23, 59, 59, 999);
  const dates = records.map(recordDate).filter(Boolean).filter((date) => date <= endDate).sort((a, b) => a - b);
  const startDate = dates[0] ? new Date(dates[0]) : addDays(endDate, -27);
  startDate.setHours(0, 0, 0, 0);
  return { startDate, endDate, startYMD: toYMD(startDate), endYMD: toYMD(endDate) };
}

export function buildWeeklyEmotionTrend(records, { startDate, endDate }) {
  const start = weekStart(startDate);
  const end = weekStart(endDate);
  const buckets = [];
  const byKey = new Map();

  for (let cursor = new Date(start); cursor <= end; cursor = addDays(cursor, 7)) {
    const key = toYMD(cursor);
    const weekEnd = addDays(cursor, 6);
    const periodStart = cursor < startDate ? startDate : cursor;
    const periodEnd = weekEnd > endDate ? endDate : weekEnd;
    const bucket = {
      key,
      label: `${periodStart.getMonth() + 1}/${periodStart.getDate()}`,
      periodLabel: `${koreanDateLabel(periodStart)} ~ ${koreanDateLabel(periodEnd)}`,
      counts: emptyCounts(),
      students: new Set(),
    };
    buckets.push(bucket);
    byKey.set(key, bucket);
  }

  records.forEach((raw) => {
    const record = classifyEmotionRecord(raw);
    const date = recordDate(raw);
    if (!record || !date || date < startDate || date > endDate) return;
    const bucket = byKey.get(toYMD(weekStart(date)));
    if (!bucket) return;
    bucket.counts[record.quadrant] += 1;
    bucket.students.add(recordStudentNumber(raw));
  });

  return buckets.map((bucket) => {
    const rates = ratesFromCounts(bucket.counts);
    return {
      key: bucket.key,
      label: bucket.label,
      periodLabel: bucket.periodLabel,
      counts: bucket.counts,
      rates,
      total: Object.values(bucket.counts).reduce((sum, value) => sum + value, 0),
      participants: [...bucket.students].filter(Boolean).length,
      comfortableRate: round(rates.comfortableHigh + rates.comfortableLow),
      uncomfortableRate: round(rates.uncomfortableHigh + rates.uncomfortableLow),
    };
  });
}

export function summarizeQuadrants(records) {
  const counts = emptyCounts();
  records.forEach((record) => {
    const quadrant = emotionQuadrant(record.emotion);
    if (quadrant) counts[quadrant] += 1;
  });
  const rates = ratesFromCounts(counts);
  return {
    counts,
    rates,
    total: Object.values(counts).reduce((sum, value) => sum + value, 0),
    comfortableRate: round(rates.comfortableHigh + rates.comfortableLow),
    uncomfortableRate: round(rates.uncomfortableHigh + rates.uncomfortableLow),
  };
}

function topEmotionWords(records, limit = 5) {
  const counts = new Map();
  records.forEach((record) => {
    if (!CATALOG_BY_NAME.has(record.emotion)) return;
    counts.set(record.emotion, (counts.get(record.emotion) || 0) + 1);
  });
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count, quadrant: emotionQuadrant(name), icon: CATALOG_BY_NAME.get(name)?.icon || '' }));
}

function profileStatus({ recent, baseline, recentRecords, lastDate, endDate }) {
  const total = recent.total + baseline.total;
  const highIntensity = recentRecords.filter((record) => emotionQuadrant(record.emotion)?.startsWith('uncomfortable') && Number(record.intensity) >= 4).length;
  const uncomfortableDelta = round(recent.uncomfortableRate - baseline.uncomfortableRate);
  const daysSinceRecord = lastDate ? Math.floor((endDate - lastDate) / 86400000) : null;
  if (total < 3 || recent.total === 0 || baseline.total === 0) {
    return { id: 'insufficient', label: '자료 확인', reason: '비교할 기록이 충분하지 않음', highIntensity, uncomfortableDelta, daysSinceRecord };
  }
  if (highIntensity >= 2 || (recent.uncomfortableRate >= 65 && uncomfortableDelta >= 20)) {
    return { id: 'priority', label: '우선 확인', reason: '강한 불편 정서가 반복되거나 크게 증가함', highIntensity, uncomfortableDelta, daysSinceRecord };
  }
  if (uncomfortableDelta >= 15 || (daysSinceRecord !== null && daysSinceRecord >= 7)) {
    return { id: 'watch', label: '변화 관찰', reason: uncomfortableDelta >= 15 ? '불편 정서 비율이 이전보다 증가함' : '최근 감정 기록이 이어지지 않음', highIntensity, uncomfortableDelta, daysSinceRecord };
  }
  return { id: 'stable', label: '안정', reason: '최근 변화가 개인의 평소 범위 안에 있음', highIntensity, uncomfortableDelta, daysSinceRecord };
}

export function buildStudentEmotionProfiles(records, students, { endDate }) {
  const recentStart = addDays(endDate, -13);
  recentStart.setHours(0, 0, 0, 0);
  const baselineStart = addDays(recentStart, -28);
  const baselineEnd = addDays(recentStart, -1);
  const comparisonPeriods = {
    baseline: `${koreanDateLabel(baselineStart)} ~ ${koreanDateLabel(baselineEnd)}`,
    recent: `${koreanDateLabel(recentStart)} ~ ${koreanDateLabel(endDate)}`,
  };
  const byStudent = new Map();
  records.forEach((record) => {
    const key = recordStudentNumber(record);
    if (!key) return;
    if (!byStudent.has(key)) byStudent.set(key, []);
    byStudent.get(key).push(record);
  });

  return students.map((student) => {
    const number = studentNumber(student);
    const studentRecords = (byStudent.get(number) || []).filter((record) => recordDate(record));
    const baselineRecords = studentRecords.filter((record) => {
      const date = recordDate(record);
      return date >= baselineStart && date < recentStart;
    });
    const recentRecords = studentRecords.filter((record) => recordDate(record) >= recentStart && recordDate(record) <= endDate);
    const baseline = summarizeQuadrants(baselineRecords);
    const recent = summarizeQuadrants(recentRecords);
    const lastDate = studentRecords.reduce((latest, record) => {
      const date = recordDate(record);
      return !latest || date > latest ? date : latest;
    }, null);
    const status = profileStatus({ recent, baseline, recentRecords, lastDate, endDate });
    return {
      id: student.id || number,
      number,
      name: student.name || `학생 ${number}`,
      baseline,
      recent,
      status,
      comparisonPeriods,
      topRecentWords: topEmotionWords(recentRecords, 3),
      firstRecordDate: studentRecords.length ? toYMD(studentRecords.map(recordDate).sort((a, b) => a - b)[0]) : '',
      lastRecordDate: toYMD(lastDate),
    };
  }).sort((a, b) => {
    const order = { priority: 0, watch: 1, insufficient: 2, stable: 3 };
    return order[a.status.id] - order[b.status.id] || Number(a.number) - Number(b.number);
  });
}

export function analyzeEmotionRecords(records, students, options = {}) {
  const range = options.startDate && options.endDate
    ? { startDate: new Date(options.startDate), endDate: new Date(options.endDate) }
    : buildEmotionDateRange(options.periodWeeks || 8, options.endDate || new Date());
  const validRecords = records.filter((record) => {
    const date = recordDate(record);
    return date && date >= range.startDate && date <= range.endDate && emotionQuadrant(record.emotion);
  });
  const summary = summarizeQuadrants(validRecords);
  const weekly = buildWeeklyEmotionTrend(validRecords, range);
  const participants = new Set(validRecords.map(recordStudentNumber).filter(Boolean)).size;
  const profileStart = addDays(range.endDate, -41);
  profileStart.setHours(0, 0, 0, 0);
  const profileRecords = records.filter((record) => {
    const date = recordDate(record);
    return date && date >= profileStart && date <= range.endDate && emotionQuadrant(record.emotion);
  });
  const profiles = buildStudentEmotionProfiles(profileRecords, students, range);
  const previous = weekly.at(-2);
  const current = weekly.at(-1);
  return {
    range,
    summary,
    weekly,
    profiles,
    topWords: topEmotionWords(validRecords),
    metrics: {
      records: validRecords.length,
      participants,
      roster: students.length,
      participationRate: students.length ? round((participants / students.length) * 100) : 0,
      priorityCount: profiles.filter((profile) => profile.status.id === 'priority').length,
      watchCount: profiles.filter((profile) => profile.status.id === 'watch').length,
      uncomfortableChange: round((current?.uncomfortableRate || 0) - (previous?.uncomfortableRate || 0)),
    },
  };
}

export function quadrantMeta(id) {
  return QUADRANT_BY_ID[id] || null;
}
