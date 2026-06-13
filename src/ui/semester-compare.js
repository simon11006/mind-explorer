/*
 * 학기초/학기말 비교 (신규 기능, 페이즈 4) — 성장추이 탭의 "학기 비교" 하위 탭.
 *
 * 입력 명세: docs/superpowers/score-fields.md
 *  - 감정나침반: intensity(1~5, 없으면 3 — 성장추이 기존 규칙) → 수치 비교(개선/유지/악화)
 *  - SCT/HTP/성격: 1차 범위에서는 기간별 "실시 건수"만(정성 before/after 화면은 후속)
 * 통계 코어: src/data/compare.js (compareClass), 기간 배정: src/data/collections.js 어댑터.
 */
import { compareClass } from '../data/compare.js';
import { getCollection } from '../data/collections.js';

// gtGetStudentKey(teacher/t-growth-trend.js:520)와 동일 규칙 — 검사 문서에서 학생 키
export function studentKeyOf(record) {
  if (record.studentId) return record.studentId;
  if (record.student) {
    return `${record.student.grade}-${record.student.class}-${record.student.number}`;
  }
  const g = record.grade || '';
  const c = record.class || '';
  const n = record.number || record.studentNumber || '';
  return `${g}-${c}-${n}`;
}

function studentNameOf(record) {
  return record.name || (record.student && record.student.name) || '';
}

// 성장추이 기존 규칙(t-growth-trend: parseInt(e.intensity) || 3)과 동일
function intensityOf(doc) {
  return parseInt(doc.intensity) || 3;
}

/**
 * @param {Object} input
 * @param {string} input.t1Month - 학기초 월 'YYYY-MM'
 * @param {string} input.t2Month - 학기말 월 'YYYY-MM'
 * @param {Array}  input.emotions - emotions 문서 배열
 * @param {Object} input.tests - { sct: docs[], htp: docs[], personality: docs[] }
 */
export function computeSemesterComparison({ t1Month, t2Month, emotions, tests }) {
  const emotionYM = getCollection('emotion').getYM;

  // 학생별 T1/T2 intensity 배열
  const byStudent = new Map();
  for (const doc of emotions || []) {
    const ym = emotionYM(doc);
    if (ym !== t1Month && ym !== t2Month) continue;
    const key = studentKeyOf(doc);
    if (!byStudent.has(key)) byStudent.set(key, { key, name: studentNameOf(doc), t1: [], t2: [] });
    const entry = byStudent.get(key);
    if (!entry.name) entry.name = studentNameOf(doc);
    (ym === t1Month ? entry.t1 : entry.t2).push(intensityOf(doc));
  }

  const pairs = [...byStudent.values()];
  const emotionResult = compareClass(pairs);
  // 이름을 결과에 합류
  const nameByKey = Object.fromEntries(pairs.map((p) => [p.key, p.name]));
  emotionResult.students = emotionResult.students.map((s) => ({ ...s, name: nameByKey[s.key] || '' }));

  // 검사 실시 현황(기간별 건수) — 어댑터 getYM으로 기간 배정
  const testCounts = {};
  for (const id of ['sct', 'htp', 'pitr', 'kfd', 'personality']) {
    const ym = getCollection(id).getYM;
    const docs = (tests && tests[id]) || [];
    testCounts[id] = {
      t1: docs.filter((d) => ym(d) === t1Month).length,
      t2: docs.filter((d) => ym(d) === t2Month).length,
    };
  }

  return { t1Month, t2Month, emotion: emotionResult, testCounts };
}

// ---------- 렌더링 ----------

const DIRECTION_LABEL = { improved: '개선', maintained: '유지', worsened: '하락' };
const TEST_LABEL = { sct: '생각 탐험수첩(SCT)', htp: '마음 그림여행(HTP)', pitr: '빗속의 나(PITR)', kfd: '우리 가족(KFD)', personality: '성격돋보기' };

function fmt(n, digits = 2) {
  return n === null || n === undefined ? '-' : Number(n.toFixed(digits)).toString();
}

export function renderSemesterCompareHTML(result) {
  const e = result.emotion;
  const pct = (v) => (v === null ? '-' : `${Math.round(v * 100)}%`);

  const rows = e.students
    .slice()
    .sort((a, b) => String(a.key).localeCompare(String(b.key), 'ko', { numeric: true }))
    .map((s) => {
      const dir = s.direction === null ? '비교불가' : DIRECTION_LABEL[s.direction];
      const dirClass = s.direction === null ? 'na' : s.direction;
      return `<tr>
        <td>${s.key}</td><td>${s.name || ''}</td>
        <td>${fmt(s.t1.mean)} <span class="sc-n">(${s.t1.count}회)</span></td>
        <td>${fmt(s.t2.mean)} <span class="sc-n">(${s.t2.count}회)</span></td>
        <td>${s.delta === null ? '-' : (s.delta > 0 ? '+' : '') + fmt(s.delta)}</td>
        <td><span class="sc-dir sc-${dirClass}">${dir}</span></td>
      </tr>`;
    })
    .join('');

  const testRows = Object.entries(result.testCounts)
    .map(([id, c]) => `<tr><td>${TEST_LABEL[id] || id}</td><td>${c.t1}건</td><td>${c.t2}건</td></tr>`)
    .join('');

  return `
  <div class="gt-semester-compare">
    <div class="sc-period-note">📌 비교 기간: <b>${result.t1Month}</b> (학기초) ↔ <b>${result.t2Month}</b> (학기말) — 선택한 기간의 첫 달과 마지막 달을 비교합니다.</div>

    <h3 class="sc-section-title">🧭 감정 강도 변화 (학급 전체)</h3>
    <div class="sc-summary-cards">
      <div class="sc-card"><div class="sc-card-num">${fmt(e.classT1Mean)} → ${fmt(e.classT2Mean)}</div><div class="sc-card-label">학급 평균 (변화 ${e.classDelta === null ? '-' : (e.classDelta > 0 ? '+' : '') + fmt(e.classDelta)})</div></div>
      <div class="sc-card sc-improved"><div class="sc-card-num">${e.counts.improved}명 <span class="sc-n">(${pct(e.ratios.improved)})</span></div><div class="sc-card-label">개선</div></div>
      <div class="sc-card sc-maintained"><div class="sc-card-num">${e.counts.maintained}명 <span class="sc-n">(${pct(e.ratios.maintained)})</span></div><div class="sc-card-label">유지</div></div>
      <div class="sc-card sc-worsened"><div class="sc-card-num">${e.counts.worsened}명 <span class="sc-n">(${pct(e.ratios.worsened)})</span></div><div class="sc-card-label">하락</div></div>
      <div class="sc-card sc-na"><div class="sc-card-num">${e.counts.insufficient}명</div><div class="sc-card-label">비교불가(한쪽 기간 기록 없음)</div></div>
    </div>

    <h3 class="sc-section-title">👧👦 학생별 변화</h3>
    <table class="sc-table">
      <thead><tr><th>학생</th><th>이름</th><th>학기초 평균</th><th>학기말 평균</th><th>변화</th><th>판정</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="6">두 기간 모두에 감정 기록이 있는 학생이 없습니다.</td></tr>'}</tbody>
    </table>

    <h3 class="sc-section-title">📋 검사 실시 현황</h3>
    <table class="sc-table sc-table-narrow">
      <thead><tr><th>검사</th><th>학기초</th><th>학기말</th></tr></thead>
      <tbody>${testRows}</tbody>
    </table>
    <p class="sc-footnote">※ 감정 강도는 1~5(기록 누락 시 3으로 간주 — 기존 성장추이와 동일 규칙). SCT/HTP는 점수가 아닌 분석 중심 검사라 건수만 표시하며, 내용 비교(before/after)는 학생 상세에서 확인하세요.</p>
  </div>`;
}

/**
 * 성장추이 탭에서 호출되는 진입점. container에 비교 화면을 그린다.
 * @param {HTMLElement} container
 * @param {Object} data - { t1Month, t2Month, emotions, tests }
 */
export function renderSemesterCompare(container, data) {
  const result = computeSemesterComparison(data);
  container.innerHTML = renderSemesterCompareHTML(result);
  return result;
}
