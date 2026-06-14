/*
 * 학기초/학기말 비교 (신규 기능, 페이즈 4) — 성장추이 탭의 "학기 비교" 하위 탭.
 *
 * 입력 명세: docs/superpowers/score-fields.md
 *  - 감정나침반: intensity(1~5, 없으면 3 — 성장추이 기존 규칙) → 수치 비교(개선/유지/악화)
 *  - SCT/HTP/성격: 1차 범위에서는 기간별 "실시 건수"만(정성 before/after 화면은 후속)
 * 통계 코어: src/data/compare.js (compareClass), 기간 배정: src/data/collections.js 어댑터.
 */
import { compareClass, summarizeScores } from '../data/compare.js';
import { getCollection } from '../data/collections.js';

// Big5 성격 영역(고정 순서). 방향(개선/악화) 판정은 하지 않는다 — 영역마다 의미가 달라
// "외향성 증가=개선"이 성립하지 않기 때문(score-fields.md §2). 변화량만 제시.
export const BIG5_DIMENSIONS = [
  { key: 'extraversion', label: '외향성' },
  { key: 'agreeableness', label: '친화성' },
  { key: 'conscientiousness', label: '성실성' },
  { key: 'neuroticism', label: '신경성' },
  { key: 'openness', label: '개방성' },
];

/**
 * 성격검사(Big5) 영역별 학급 평균 변화량.
 * @param {Object} input
 * @param {string} input.t1Month 'YYYY-MM'
 * @param {string} input.t2Month 'YYYY-MM'
 * @param {Array}  input.personality personalityResults 문서 배열(scores: {dim: 1~5})
 */
export function computeBig5Comparison(input) {
  const { t1Months, t2Months } = resolveWindows(input);
  const t1Set = new Set(t1Months);
  const t2Set = new Set(t2Months);
  const ym = getCollection('personality').getYM;
  const personality = input.personality;
  const t1Docs = (personality || []).filter((d) => t1Set.has(ym(d)));
  const t2Docs = (personality || []).filter((d) => t2Set.has(ym(d)));
  const dimensions = BIG5_DIMENSIONS.map(({ key, label }) => {
    const t1 = summarizeScores(t1Docs.map((d) => d.scores && d.scores[key]));
    const t2 = summarizeScores(t2Docs.map((d) => d.scores && d.scores[key]));
    const delta = t1.mean !== null && t2.mean !== null ? t2.mean - t1.mean : null;
    return { key, label, t1, t2, delta };
  });
  return { t1Count: t1Docs.length, t2Count: t2Docs.length, dimensions };
}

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

// 'YYYY-MM' 시작~끝(포함)을 월 배열로. 잘못된 입력/역순은 빈 배열.
export function monthsInRange(start, end) {
  if (!start || !end) return [];
  const [sy, sm] = start.split('-').map(Number);
  const [ey, em] = end.split('-').map(Number);
  if (!sy || !sm || !ey || !em) return [];
  const out = [];
  let y = sy;
  let m = sm;
  for (let i = 0; i < 240 && (y < ey || (y === ey && m <= em)); i++) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

// 월 배열을 전반(학기초)/후반(학기말)으로 분할. 홀수면 가운데 달은 양쪽 모두 제외(경계 모호 방지).
export function splitMonthsHalf(months) {
  const n = (months || []).length;
  const half = Math.floor(n / 2);
  return { t1: months.slice(0, half), t2: months.slice(n - half) };
}

// 입력에서 T1/T2 월 집합을 정한다. 우선순위:
//   1) t1Months/t2Months(배열 직접 지정)
//   2) 단일 t1Month/t2Month(하위호환)
//   3) startMonth/endMonth 범위만 준 경우 → 전반(학기초)/후반(학기말) 자동 분할
function resolveWindows(input) {
  if (input.t1Months || input.t2Months) {
    return { t1Months: input.t1Months || [], t2Months: input.t2Months || [] };
  }
  if (input.t1Month || input.t2Month) {
    return {
      t1Months: input.t1Month ? [input.t1Month] : [],
      t2Months: input.t2Month ? [input.t2Month] : [],
    };
  }
  if (input.startMonth && input.endMonth) {
    const months = monthsInRange(input.startMonth, input.endMonth);
    if (months.length >= 2) {
      const { t1, t2 } = splitMonthsHalf(months);
      return { t1Months: t1, t2Months: t2 };
    }
    return { t1Months: [input.startMonth], t2Months: [input.endMonth] };
  }
  return { t1Months: [], t2Months: [] };
}

function windowLabel(months) {
  if (!months || months.length === 0) return '-';
  if (months.length === 1) return months[0];
  return `${months[0]} ~ ${months[months.length - 1]}`;
}

/**
 * @param {Object} input
 * @param {string} input.t1Month - 학기초 월 'YYYY-MM'
 * @param {string} input.t2Month - 학기말 월 'YYYY-MM'
 * @param {Array}  input.emotions - emotions 문서 배열
 * @param {Object} input.tests - { sct: docs[], htp: docs[], personality: docs[] }
 */
export function computeSemesterComparison(input) {
  const { emotions, tests } = input;
  const { t1Months, t2Months } = resolveWindows(input);
  const t1Set = new Set(t1Months);
  const t2Set = new Set(t2Months);
  const emotionYM = getCollection('emotion').getYM;

  // 학생별 T1/T2 intensity 배열
  const byStudent = new Map();
  for (const doc of emotions || []) {
    const ym = emotionYM(doc);
    if (!t1Set.has(ym) && !t2Set.has(ym)) continue;
    const key = studentKeyOf(doc);
    if (!byStudent.has(key)) byStudent.set(key, { key, name: studentNameOf(doc), t1: [], t2: [] });
    const entry = byStudent.get(key);
    if (!entry.name) entry.name = studentNameOf(doc);
    (t1Set.has(ym) ? entry.t1 : entry.t2).push(intensityOf(doc));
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
      t1: docs.filter((d) => t1Set.has(ym(d))).length,
      t2: docs.filter((d) => t2Set.has(ym(d))).length,
    };
  }

  // 성격(Big5) 영역별 변화량 — 방향 판정 없이 수치 변화만
  const big5 = computeBig5Comparison({
    t1Months,
    t2Months,
    personality: (tests && tests.personality) || [],
  });

  // PITR/KFD 정성 before/after — AI 관심도 변화(완화/유지/심화)
  const drawing = computeDrawingQualitative({
    t1Months,
    t2Months,
    pitr: (tests && tests.pitr) || [],
    kfd: (tests && tests.kfd) || [],
  });

  return {
    // 하위호환: 단일 월 소비처를 위해 각 윈도우의 첫/끝 월을 노출
    t1Month: t1Months[0] || '',
    t2Month: t2Months[t2Months.length - 1] || '',
    t1Label: windowLabel(t1Months),
    t2Label: windowLabel(t2Months),
    t1Months,
    t2Months,
    emotion: emotionResult,
    testCounts,
    big5,
    drawing,
  };
}

// 그림검사 AI 종합해석의 관심도(높을수록 관심 필요). 학기초/말 변화의 방향 판정에 사용.
const ATTENTION_ORDER = { '높음': 3, '보통': 2, '낮음': 1 };

function latestInWindow(docs, ym, windowSet) {
  const inWin = docs.filter((d) => windowSet.has(ym(d)));
  if (inWin.length === 0) return null;
  inWin.sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));
  return inWin[0];
}

/**
 * PITR/KFD 정성 before/after — 학생별 학기초/학기말 "최신 검사"의 AI 관심도 변화.
 * 두 구간 모두에 검사가 있는 학생만 비교(억지 추정 없음). 관심도 하락=완화(개선), 상승=심화.
 * @param {Object} input { t1Months, t2Months, pitr: docs[], kfd: docs[] }
 */
export function computeDrawingQualitative(input) {
  const { t1Months, t2Months } = resolveWindows(input);
  const t1Set = new Set(t1Months);
  const t2Set = new Set(t2Months);
  const out = {};
  for (const id of ['pitr', 'kfd']) {
    const ym = getCollection(id).getYM;
    const docsAll = input[id] || [];
    const byStudent = new Map();
    for (const d of docsAll) {
      const key = studentKeyOf(d);
      if (!byStudent.has(key)) byStudent.set(key, []);
      byStudent.get(key).push(d);
    }
    const students = [];
    const counts = { improved: 0, maintained: 0, worsened: 0, insufficient: 0 };
    for (const [key, docs] of byStudent) {
      const t1Doc = latestInWindow(docs, ym, t1Set);
      const t2Doc = latestInWindow(docs, ym, t2Set);
      if (!t1Doc || !t2Doc) continue; // before/after 둘 다 있어야 비교
      const t1Level = (t1Doc.analysis && t1Doc.analysis.level) || null;
      const t2Level = (t2Doc.analysis && t2Doc.analysis.level) || null;
      let direction = null;
      if (ATTENTION_ORDER[t1Level] && ATTENTION_ORDER[t2Level]) {
        const delta = ATTENTION_ORDER[t2Level] - ATTENTION_ORDER[t1Level];
        direction = delta < 0 ? 'improved' : delta > 0 ? 'worsened' : 'maintained';
      }
      if (direction === null) counts.insufficient += 1;
      else counts[direction] += 1;
      students.push({
        key,
        name: studentNameOf(t2Doc) || studentNameOf(t1Doc),
        t1: { level: t1Level, summary: (t1Doc.analysis && t1Doc.analysis.summary) || '', date: t1Doc.date || '' },
        t2: { level: t2Level, summary: (t2Doc.analysis && t2Doc.analysis.summary) || '', date: t2Doc.date || '' },
        direction,
      });
    }
    out[id] = { students, counts };
  }
  return out;
}

// ---------- 렌더링 ----------

const DIRECTION_LABEL = { improved: '개선', maintained: '유지', worsened: '하락' };
const TEST_LABEL = { sct: '생각 탐험수첩(SCT)', htp: '마음 그림여행(HTP)', pitr: '빗속의 나(PITR)', kfd: '우리 가족(KFD)', personality: '성격돋보기' };

function fmt(n, digits = 2) {
  return n === null || n === undefined ? '-' : Number(n.toFixed(digits)).toString();
}

// Big5 영역별 변화량 표(방향 판정 없음 — 증가/감소 부호만). 데이터 없으면 섹션 생략.
export function renderBig5HTML(big5) {
  if (!big5 || (big5.t1Count === 0 && big5.t2Count === 0)) return '';
  const rows = big5.dimensions
    .map((d) => {
      const sign = d.delta === null ? '-' : (d.delta > 0 ? '+' : '') + fmt(d.delta);
      const cls = d.delta === null ? 'na' : d.delta > 0 ? 'up' : d.delta < 0 ? 'down' : 'flat';
      return `<tr>
        <td>${d.label}</td>
        <td>${fmt(d.t1.mean)} <span class="sc-n">(${d.t1.count}명)</span></td>
        <td>${fmt(d.t2.mean)} <span class="sc-n">(${d.t2.count}명)</span></td>
        <td><span class="sc-delta sc-delta-${cls}">${sign}</span></td>
      </tr>`;
    })
    .join('');
  return `
    <h3 class="sc-section-title">🔍 성격(Big5) 영역별 변화 — 학급 평균</h3>
    <table class="sc-table sc-table-narrow">
      <thead><tr><th>영역</th><th>학기초(${big5.t1Count}명)</th><th>학기말(${big5.t2Count}명)</th><th>변화량</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="sc-footnote">※ 성격검사 점수(1~5)는 높낮이가 곧 좋고 나쁨을 뜻하지 않으므로 개선/하락 판정 없이 <b>변화량(±)</b>만 표시합니다.</p>`;
}

// PITR/KFD 정성 before/after 섹션. 두 구간 비교가 가능한 학생이 한 명도 없으면 생략.
const DRAW_DIR_LABEL = { improved: '완화', maintained: '유지', worsened: '심화', null: '판정불가' };
const DRAW_TEST_LABEL = { pitr: '🌧️ 빗속의 나(PITR)', kfd: '🏡 우리 가족(KFD)' };

function escapeText(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function renderDrawingQualitativeHTML(drawing) {
  if (!drawing) return '';
  const blocks = ['pitr', 'kfd']
    .map((id) => {
      const d = drawing[id];
      if (!d || d.students.length === 0) return '';
      const rows = d.students
        .slice()
        .sort((a, b) => String(a.key).localeCompare(String(b.key), 'ko', { numeric: true }))
        .map((s) => {
          const dirKey = s.direction === null ? 'null' : s.direction;
          const lvl = (v) => (v ? escapeText(v) : '-');
          return `<tr>
            <td>${escapeText(s.key)}</td><td>${escapeText(s.name)}</td>
            <td>관심도 ${lvl(s.t1.level)} <span class="sc-n">(${escapeText(s.t1.date)})</span></td>
            <td>관심도 ${lvl(s.t2.level)} <span class="sc-n">(${escapeText(s.t2.date)})</span></td>
            <td><span class="sc-dir sc-draw-${dirKey}">${DRAW_DIR_LABEL[dirKey]}</span></td>
          </tr>`;
        })
        .join('');
      const c = d.counts;
      return `
        <h4 class="sc-draw-subtitle">${DRAW_TEST_LABEL[id]} <span class="sc-n">완화 ${c.improved} · 유지 ${c.maintained} · 심화 ${c.worsened}${c.insufficient ? ` · 판정불가 ${c.insufficient}` : ''}</span></h4>
        <table class="sc-table">
          <thead><tr><th>학생</th><th>이름</th><th>학기초(최신)</th><th>학기말(최신)</th><th>변화</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`;
    })
    .join('');
  if (!blocks.trim()) return '';
  return `
    <h3 class="sc-section-title">🖼️ 그림검사 관심도 변화 (학기초 → 학기말)</h3>
    ${blocks}
    <p class="sc-footnote">※ 두 구간 모두에 검사가 있는 학생만 비교합니다. 관심도는 AI 종합해석의 참고 지표이며(높음/보통/낮음), <b>완화=관심도 하락, 심화=관심도 상승</b>입니다. 자세한 그림·문답·해석은 학생 상세에서 확인하세요.</p>`;
}

export function renderSemesterCompareHTML(result, pickerHTML = '') {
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
    ${pickerHTML}
    <div class="sc-period-note">📌 비교 시점: <b>${result.t1Label || result.t1Month}</b> (학기초) ↔ <b>${result.t2Label || result.t2Month}</b> (학기말) — 위에서 비교할 두 달을 직접 고를 수 있어요.</div>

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

    ${renderBig5HTML(result.big5)}

    ${renderDrawingQualitativeHTML(result.drawing)}

    <h3 class="sc-section-title">📋 검사 실시 현황</h3>
    <table class="sc-table sc-table-narrow">
      <thead><tr><th>검사</th><th>학기초</th><th>학기말</th></tr></thead>
      <tbody>${testRows}</tbody>
    </table>
    <p class="sc-footnote">※ 감정 강도는 1~5(기록 누락 시 3으로 간주 — 기존 성장추이와 동일 규칙). SCT/HTP는 점수가 아닌 분석 중심 검사라 건수만 표시하며, 내용 비교(before/after)는 학생 상세에서 확인하세요.</p>
  </div>`;
}

// 데이터에 실제로 존재하는 월(YM)들의 정렬된 목록 — 드롭다운 선택지(폴백용).
export function availableMonths(data) {
  const set = new Set();
  const emotionYM = getCollection('emotion').getYM;
  for (const d of data.emotions || []) { const m = emotionYM(d); if (m) set.add(m); }
  const tests = data.tests || {};
  for (const id of ['sct', 'htp', 'pitr', 'kfd', 'personality']) {
    const ym = getCollection(id).getYM;
    for (const d of tests[id] || []) { const m = ym(d); if (m) set.add(m); }
  }
  return [...set].sort();
}

function monthOptions(months, selected) {
  return months
    .map((m) => `<option value="${m}"${m === selected ? ' selected' : ''}>${m}</option>`)
    .join('');
}

function renderPickerHTML(months, t1, t2) {
  return `<div class="sc-picker">
    <label class="sc-picker-field">학기초 월
      <select id="sc-pick-t1" class="sc-picker-select">${monthOptions(months, t1)}</select>
    </label>
    <span class="sc-picker-arrow">↔</span>
    <label class="sc-picker-field">학기말 월
      <select id="sc-pick-t2" class="sc-picker-select">${monthOptions(months, t2)}</select>
    </label>
  </div>`;
}

/**
 * 성장추이 탭에서 호출되는 진입점. container에 비교 화면을 그린다.
 * 상단에 학기초/학기말 월 드롭다운을 두고, 교사가 비교할 두 달을 직접 고르면 즉시 다시 계산한다.
 * @param {HTMLElement} container
 * @param {Object} data - { startMonth, endMonth, t1Month?, t2Month?, emotions, tests }
 */
export function renderSemesterCompare(container, data) {
  // 선택지: 상단에서 고른 기간 범위(있으면) 안의 모든 달. 없으면 데이터에 존재하는 달.
  let months = data.startMonth && data.endMonth ? monthsInRange(data.startMonth, data.endMonth) : [];
  if (months.length === 0) months = availableMonths(data);
  // 안전장치: 비어 있으면 시작/끝 월이라도
  if (months.length === 0 && data.startMonth) months = [data.startMonth];

  // 초기 선택: 명시값 우선, 없으면 범위의 양 끝
  let t1 = data.t1Month || months[0] || '';
  let t2 = data.t2Month || months[months.length - 1] || '';

  let lastResult = null;
  function draw() {
    const result = computeSemesterComparison({
      t1Month: t1,
      t2Month: t2,
      emotions: data.emotions,
      tests: data.tests,
    });
    lastResult = result;
    container.innerHTML = renderSemesterCompareHTML(result, renderPickerHTML(months, t1, t2));
    const s1 = container.querySelector('#sc-pick-t1');
    const s2 = container.querySelector('#sc-pick-t2');
    if (s1) s1.addEventListener('change', () => { t1 = s1.value; draw(); });
    if (s2) s2.addEventListener('change', () => { t2 = s2.value; draw(); });
  }
  draw();
  return lastResult;
}
