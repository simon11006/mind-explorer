/*
 * 마음 지표 (과제 B, 비병리화) — 성장추이 탭의 "마음 지표(새 모델)" 하위 탭 렌더러.
 * 플래그(?measure=new) 뒤에서만 노출. 기존 건강도/위험도 화면은 불변.
 *
 * 설계: docs/superpowers/specs/2026-06-17-measurement-model-redesign-design.md
 * 코어(순수): src/data/measurement.js. 이 파일은 학생별로 묶어 코어를 호출하고 HTML을 만든다.
 */
import {
  emotionGranularity,
  intensitySummary,
  intensityTrend,
  emotionDistribution,
  supportSignals,
} from '../data/measurement.js';
import { studentKeyOf } from './semester-compare.js';

const TREND_LABEL = { eased: '완화', same: '유지', worsened: '심화', na: '비교 어려움' };
const FAMILY_LABEL = {
  joy: '기쁨', calm: '편안', sad: '슬픔', anger: '분노', worry: '걱정', neutral: '그 밖',
};

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );
}
function intensityOf(e) {
  return parseInt(e && e.intensity, 10) || 3;
}
function nameOf(e) {
  return e.name || (e.student && e.student.name) || '';
}

// 감정 기록을 학생별로 묶어 비병리화 지표를 계산. 입력 emotions = 감정나침반 문서 배열.
export function computeMeasurement(input) {
  const { emotions = [], thresholds } = input || {};
  const byStudent = new Map();
  for (const e of emotions) {
    if (!e || !e.emotion) continue;
    const key = studentKeyOf(e);
    if (!byStudent.has(key)) byStudent.set(key, { key, name: nameOf(e), recs: [] });
    byStudent.get(key).recs.push({ emotion: e.emotion, intensity: intensityOf(e), date: e.date });
  }

  const students = [...byStudent.values()].map((s) => ({
    key: s.key,
    name: s.name,
    granularity: emotionGranularity(s.recs),
    intensity: intensitySummary(s.recs),
    trend: intensityTrend(s.recs),
    distribution: emotionDistribution(s.recs),
    signals: supportSignals(s.recs, { thresholds }).filter((sig) => sig.active),
  }));

  const all = emotions
    .filter((e) => e && e.emotion)
    .map((e) => ({ emotion: e.emotion, intensity: intensityOf(e), date: e.date }));
  const trendCounts = { eased: 0, same: 0, worsened: 0, na: 0 };
  for (const s of students) trendCounts[s.trend.direction === null ? 'na' : s.trend.direction]++;

  const classSummary = {
    studentCount: students.length,
    recordCount: all.length,
    avgDistinctEmotions: students.length
      ? students.reduce((a, s) => a + s.granularity.distinctEmotions, 0) / students.length
      : 0,
    distribution: emotionDistribution(all),
    trendCounts,
    studentsWithSignals: students.filter((s) => s.signals.length > 0).length,
  };

  return { classSummary, students };
}

function familyBars(byFamily) {
  const order = ['joy', 'calm', 'sad', 'anger', 'worry', 'neutral'];
  const max = Math.max(1, ...order.map((f) => byFamily[f] || 0));
  return order
    .map((f) => {
      const n = byFamily[f] || 0;
      const w = Math.round((n / max) * 100);
      return `<div class="mm-fam-row"><span class="mm-fam-label">${FAMILY_LABEL[f]}</span>
        <span class="mm-fam-bar"><span class="mm-fam-fill mm-fam-${f}" style="width:${w}%"></span></span>
        <span class="mm-fam-n">${n}</span></div>`;
    })
    .join('');
}

// 순수 HTML 생성(XSS 이스케이프). 학급 요약 + 학생별 표.
export function renderMeasurementHTML(result) {
  const c = result.classSummary;
  const fmt1 = (v) => (v === null || v === undefined ? '-' : Math.round(v * 10) / 10);

  const summaryCards = `
    <div class="mm-cards">
      <div class="mm-card"><div class="mm-card-num">${fmt1(c.avgDistinctEmotions)}</div><div class="mm-card-label">학생당 평균 감정 어휘 수</div></div>
      <div class="mm-card"><div class="mm-card-num">${c.trendCounts.eased}·${c.trendCounts.worsened}</div><div class="mm-card-label">강도 완화·심화 학생</div></div>
      <div class="mm-card"><div class="mm-card-num">${c.studentsWithSignals}</div><div class="mm-card-label">살펴볼 신호가 있는 학생</div></div>
      <div class="mm-card"><div class="mm-card-num">${c.studentCount}</div><div class="mm-card-label">학생 수 (기록 ${c.recordCount}건)</div></div>
    </div>`;

  const distribution = `
    <div class="mm-section">
      <h4>감정 분포 (가치판단 아님 — 모든 감정은 정상이에요)</h4>
      <div class="mm-fam-bars">${familyBars(c.distribution.byFamily)}</div>
    </div>`;

  const rows = result.students
    .slice()
    .sort((a, b) => String(a.key).localeCompare(String(b.key), 'ko', { numeric: true }))
    .map((s) => {
      const trend = TREND_LABEL[s.trend.direction === null ? 'na' : s.trend.direction];
      const trendClass = s.trend.direction === null ? 'na' : s.trend.direction;
      const sigNames = s.signals.map((sig) => `<span class="mm-sig">${escapeHtml(sig.message)}</span>`).join('');
      return `<tr>
        <td>${escapeHtml(s.key)}</td>
        <td>${escapeHtml(s.name)}</td>
        <td>${s.granularity.distinctEmotions}<span class="mm-sub">가지</span></td>
        <td><span class="mm-trend mm-${trendClass}">${trend}</span></td>
        <td>${s.intensity.negMeanIntensity === null ? '-' : fmt1(s.intensity.negMeanIntensity)}</td>
        <td>${sigNames || '<span class="mm-none">—</span>'}</td>
      </tr>`;
    })
    .join('');

  const table = `
    <div class="mm-section">
      <h4>학생별 마음 지표</h4>
      <table class="mm-table">
        <thead><tr><th>학생</th><th>이름</th><th>감정 어휘</th><th>강한 힘듦 추이</th><th>힘든 감정 평균 강도</th><th>살펴볼 신호</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="6" class="mm-empty">표시할 데이터가 없습니다.</td></tr>'}</tbody>
      </table>
    </div>`;

  return `<div class="measurement-view">
    <p class="mm-disclaimer">이 지표는 진단이 아니라 대화의 출발점이에요. "관심 필요" 기준은 선생님이 정합니다.</p>
    ${summaryCards}
    ${distribution}
    ${table}
  </div>`;
}

// 컨테이너에 마운트(데이터 계산 → HTML 주입). data.emotions = 감정 문서 배열.
export function renderMeasurementView(container, data) {
  if (!container) return;
  const result = computeMeasurement(data || {});
  container.innerHTML = renderMeasurementHTML(result);
}
