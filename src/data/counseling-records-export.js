// 상담 기록 탭의 기간(월/학년도) 계산, 상담 대상(학생/학부모) 표기, CSV 내보내기, 지난 상담 기록 생성.
// 모두 순수 함수 — 화면(React)과 classic 저장 흐름이 같이 쓴다.
import { getResultText, normalizeRelatedStudents, formatRelatedStudents, normalizeCounselee } from './counseling-view-model.js';

// 'YYYY-MM-DD'(또는 Date로 해석 가능한 값) → { year, month(0~11) }. 문자열은 시간대 영향 없이 직접 자른다.
export function parseRecordDate(value) {
  if (!value) return null;
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(value));
  if (m) return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate() };
}

// 학년도: 3월~다음 해 2월. 2027년 2월 기록은 2026학년도.
export function getSchoolYear(year, month) {
  return month >= 2 ? year : year - 1;
}

export function getSchoolYearOfDate(value) {
  const p = parseRecordDate(value);
  return p ? getSchoolYear(p.year, p.month) : null;
}

export function getSchoolYearLabel(schoolYear) {
  return `${schoolYear}학년도`;
}

export function getSchoolYearRangeLabel(schoolYear) {
  return `${schoolYear}.3 ~ ${schoolYear + 1}.2`;
}

// period: { mode: 'month', year, month } | { mode: 'schoolYear', schoolYear }
export function isRecordInPeriod(record, period) {
  const p = parseRecordDate(record?.date);
  if (!p || !period) return false;
  if (period.mode === 'schoolYear') return getSchoolYear(p.year, p.month) === period.schoolYear;
  return p.year === period.year && p.month === period.month;
}

export function shiftPeriod(period, direction) {
  if (period.mode === 'schoolYear') return { ...period, schoolYear: period.schoolYear + direction };
  let { year, month } = period;
  month += direction;
  if (month < 0) { month = 11; year -= 1; }
  if (month > 11) { month = 0; year += 1; }
  return { ...period, year, month };
}

// 월 ↔ 학년도 전환 시 지금 보던 시점을 기준으로 맞춘다.
export function switchPeriodMode(period, mode, now = new Date()) {
  if (period.mode === mode) return period;
  if (mode === 'schoolYear') {
    return { mode, schoolYear: getSchoolYear(period.year ?? now.getFullYear(), period.month ?? now.getMonth()), year: period.year, month: period.month };
  }
  // 학년도 → 월: 이전에 보던 달이 그 학년도 안이면 유지, 아니면 그 학년도의 3월(현재 학년도면 이번 달).
  const sy = period.schoolYear;
  if (period.year != null && getSchoolYear(period.year, period.month) === sy) {
    return { mode, year: period.year, month: period.month };
  }
  if (getSchoolYear(now.getFullYear(), now.getMonth()) === sy) {
    return { mode, year: now.getFullYear(), month: now.getMonth() };
  }
  return { mode, year: sy, month: 2 };
}

export function getPeriodLabel(period) {
  if (period.mode === 'schoolYear') return getSchoolYearLabel(period.schoolYear);
  return `${period.year}년 ${period.month + 1}월`;
}

export const PARENT_RELATIONS = ['어머니', '아버지', '보호자'];

export function getCounseleeLabel(record) {
  if (record?.counselee !== 'parent') return '학생';
  return record.parentRelation ? `학부모(${record.parentRelation})` : '학부모';
}

export function isParentCounseling(record) {
  return record?.counselee === 'parent';
}

export { normalizeCounselee };

const CONDITION_TEXT = {
  excellent: '매우 좋음', good: '좋음', normal: '보통', concern: '우려', serious: '심각',
};

const CSV_COLUMNS = [
  ['날짜', (r) => r.date || ''],
  ['시간', (r) => r.time || ''],
  ['장소', (r) => r.location || ''],
  ['번호', (r) => r.studentNumber ?? ''],
  ['학생 이름', (r) => r.studentName || ''],
  ['상담 대상', (r) => getCounseleeLabel(r)],
  ['주제', (r) => r.topic || ''],
  ['상담 내용', (r) => r.summary || r.content || ''],
  ['관련 학생', (r) => formatRelatedStudents(r.relatedStudents)],
  ['교사 의견 및 지도 내용', (r) => r.teacherOpinion || ''],
  ['상담 결과', (r) => (r.result ? getResultText(r.result) : '')],
  ['학생 상태', (r) => CONDITION_TEXT[r.studentCondition] || r.studentCondition || ''],
  ['추가 메모', (r) => r.notes || ''],
  ['추가 상담 필요', (r) => (r.followUpNeeded ? '예' : '')],
  ['다음 상담 예정일', (r) => r.nextDate || ''],
  ['상담 교사', (r) => r.teacherName || ''],
];

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// 엑셀에서 한글이 깨지지 않도록 UTF-8 BOM을 붙인다.
export function buildCounselingRecordsCsv(records) {
  const rows = [CSV_COLUMNS.map(([h]) => h)];
  for (const r of records) rows.push(CSV_COLUMNS.map(([, get]) => get(r)));
  return '﻿' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function getCounselingCsvFileName(period, { className = '' } = {}) {
  const label = period.mode === 'schoolYear'
    ? getSchoolYearLabel(period.schoolYear)
    : `${period.year}년_${String(period.month + 1).padStart(2, '0')}월`;
  return `상담기록_${className ? `${className}_` : ''}${label}.csv`.replace(/\s+/g, '_');
}

export function sortRecordsByDateTime(records) {
  return [...records].sort((a, b) => {
    const ka = `${a.date || ''} ${a.time || ''}`;
    const kb = `${b.date || ''} ${b.time || ''}`;
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
}

// '지난 상담 바로 기록' 폼 → 완료 상태 상담 기록 문서.
// ctx: { school, grade, classNum, teacherId, teacherName, now }
export function buildPastCounselingRecord(data, ctx = {}) {
  const now = ctx.now || new Date();
  const [studentNumber, ...nameParts] = String(data.student || '').split('|');
  const teacherOpinion = String(data.teacherOpinion ?? '').trim();
  return {
    studentNumber,
    studentName: nameParts.join('|'),
    school: ctx.school,
    grade: ctx.grade,
    class: ctx.classNum,
    teacherId: ctx.teacherId,
    teacherName: ctx.teacherName,
    date: data.date,
    time: data.time,
    location: data.location,
    topic: data.topic,
    ...normalizeCounselee(data),
    status: 'completed',
    summary: data.summary,
    result: data.result,
    studentCondition: data.studentCondition || null,
    notes: data.notes || null,
    relatedStudents: normalizeRelatedStudents(data.relatedStudents),
    teacherOpinion: teacherOpinion || null,
    followUpNeeded: data.result === 'follow-up',
    nextDate: data.nextDate || null,
    createdAt: now.toISOString(),
    completedAt: now.toISOString(),
    createdBy: ctx.teacherName,
    updatedBy: ctx.teacherName || 'Unknown',
    recordedDirectly: true,
  };
}

export function createCounselingRecordId(now = Date.now(), rand = Math.random) {
  return `counseling_${now}_${rand().toString(36).substr(2, 9)}`;
}
