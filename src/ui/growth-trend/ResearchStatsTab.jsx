import React, { useMemo, useState, useEffect } from 'react';
import { ChartCanvas } from './ChartCanvas.jsx';
import { exportResearchExcel } from './export.js';
import {
  calcStudentLevelStats, calcDescriptiveStats, calcPrePostComparison,
  calcCorrelationMatrix, calcParticipationRate, calcRCI,
} from '../../data/growth-trend-stats.js';
import { buildPrePostConfig, buildParticipationRateConfig, buildRCIChartConfig } from './research-stats-charts.js';

function DescriptiveRows({ desc }) {
  return desc.rows.map((r) => (
    <tr key={r.label}>
      <td className="rs-var-name">{r.label}</td>
      <td>{r.pre.m}</td><td>{r.pre.sd}</td><td>{r.pre.mdn}</td>
      <td>{r.post.m}</td><td>{r.post.sd}</td><td>{r.post.mdn}</td>
    </tr>
  ));
}

function PrePostRows({ prepost }) {
  return prepost.map((r) => {
    if (r.insufficient) {
      return (
        <tr key={r.label}>
          <td className="rs-var-name">{r.label}</td>
          <td colSpan="8" style={{ color: '#aaa', textAlign: 'center' }}>데이터 부족 (N={r.n})</td>
        </tr>
      );
    }
    const sigIcon = r.significant ? '✅' : '—';
    const pStr = r.p < 0.001 ? '<.001' : r.p < 0.01 ? '<.01' : r.p < 0.05 ? '<.05' : r.p.toFixed(3);
    const effectClass = r.effectLabel === '큰 효과' ? 'large' : r.effectLabel === '중간 효과' ? 'medium' : r.effectLabel === '작은 효과' ? 'small' : 'none';
    return (
      <tr key={r.label} className={r.significant ? 'rs-sig-row' : ''}>
        <td className="rs-var-name">{r.label}</td>
        <td>{r.preMean.toFixed(3)}({r.preSD.toFixed(3)})</td>
        <td>{r.postMean.toFixed(3)}({r.postSD.toFixed(3)})</td>
        <td className={r.diffMean > 0 ? 'rs-positive' : r.diffMean < 0 ? 'rs-negative' : ''}>{r.diffMean > 0 ? '+' : ''}{r.diffMean.toFixed(3)}</td>
        <td>{r.W.toFixed(1)}</td>
        <td>{pStr}</td>
        <td>{sigIcon}</td>
        <td>{r.cohenD.toFixed(3)}</td>
        <td><span className={`rs-effect-badge rs-effect-${effectClass}`}>{r.effectLabel}</span></td>
      </tr>
    );
  });
}

function CorrRows({ corr }) {
  return corr.matrix.map((row, i) => (
    <tr key={corr.labels[i]}>
      <td className="rs-var-name">{corr.labels[i]}</td>
      {row.map((val, j) => {
        const cls = i === j ? 'rs-corr-diag'
          : val >= 0.5 ? 'rs-corr-strong-pos' : val >= 0.3 ? 'rs-corr-mod-pos'
          : val <= -0.5 ? 'rs-corr-strong-neg' : val <= -0.3 ? 'rs-corr-mod-neg' : '';
        return <td key={j} className={cls}>{i === j ? '1.00' : val.toFixed(2)}</td>;
      })}
    </tr>
  ));
}

function MonthSelect({ id, value, onChange, options }) {
  return (
    <select id={id} className="rs-month-sel" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
    </select>
  );
}

// teacher/t-growth-trend.js Sub-Tab D(연구 통계)의 React 이전.
export function ResearchStatsTab({ data, months, helpers, isAdminMode, teacherInfo, selectedSchool, startMonth, endMonth, researchPeriod, onApplyResearchPeriod, researchPeriods }) {
  const { emotionData, worryData, relationshipData } = data;
  const { formatMonth, getMonthFromDate, classifyEmotion } = helpers;

  const [preStart, setPreStart] = useState(researchPeriod.researchPreStart || months[0] || '');
  const [preEnd, setPreEnd] = useState(researchPeriod.researchPreEnd || months[0] || '');
  const [postStart, setPostStart] = useState(researchPeriod.researchPostStart || months[months.length - 1] || '');
  const [postEnd, setPostEnd] = useState(researchPeriod.researchPostEnd || months[months.length - 1] || '');

  useEffect(() => {
    if (months.length === 0) return;
    setPreStart((v) => v || months[0]);
    setPreEnd((v) => v || months[0]);
    setPostStart((v) => v || months[months.length - 1]);
    setPostEnd((v) => v || months[months.length - 1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [months.length]);

  const studentStats = useMemo(
    () => (months.length < 2 ? [] : calcStudentLevelStats({ emotionData, worryData, relationshipData }, researchPeriods, classifyEmotion, getMonthFromDate)),
    [months.length, emotionData, worryData, relationshipData, researchPeriods]
  );
  const descriptive = useMemo(() => calcDescriptiveStats(studentStats, researchPeriods.preMonths, researchPeriods.postMonths), [studentStats, researchPeriods]);
  const prepost = useMemo(() => calcPrePostComparison(studentStats), [studentStats]);
  const corr = useMemo(() => calcCorrelationMatrix(studentStats), [studentStats]);
  const participation = useMemo(() => calcParticipationRate(months, data.studentData, emotionData, getMonthFromDate), [months, data.studentData, emotionData]);
  const rciResults = useMemo(() => calcRCI(studentStats), [studentStats]);

  const prepostConfig = useMemo(() => buildPrePostConfig(prepost), [prepost]);
  const participationConfig = useMemo(() => buildParticipationRateConfig(participation, formatMonth), [participation]);
  const rciConfig = useMemo(() => buildRCIChartConfig(rciResults), [rciResults]);

  const monthOptions = months.map((m) => ({ value: m, label: formatMonth(m) }));

  if (emotionData.length === 0) {
    return <div className="growth-trend-empty"><div className="empty-icon">📊</div><h3>분석할 데이터가 없습니다</h3></div>;
  }

  const analysisTarget = (!isAdminMode && teacherInfo?.grade && teacherInfo?.class)
    ? `${selectedSchool} ${teacherInfo.grade}학년 ${teacherInfo.class}반`
    : selectedSchool;

  function applyPeriod() {
    onApplyResearchPeriod({
      researchPreStart: preStart, researchPreEnd: preEnd,
      researchPostStart: postStart, researchPostEnd: postEnd,
    });
  }

  return (
    <div className="research-stats-container">
      <div className="rs-section rs-period-selector">
        <h4 className="rs-section-title"><i className="bx bx-calendar-edit" /> 사전·사후 기간 설정</h4>
        <div className="rs-period-grid">
          <div className="rs-period-row">
            <span className="rs-period-label">사전(Pre)</span>
            <MonthSelect id="rs-pre-start" value={preStart} onChange={setPreStart} options={monthOptions} />
            <span className="rs-period-sep">~</span>
            <MonthSelect id="rs-pre-end" value={preEnd} onChange={setPreEnd} options={monthOptions} />
          </div>
          <div className="rs-period-row">
            <span className="rs-period-label">사후(Post)</span>
            <MonthSelect id="rs-post-start" value={postStart} onChange={setPostStart} options={monthOptions} />
            <span className="rs-period-sep">~</span>
            <MonthSelect id="rs-post-end" value={postEnd} onChange={setPostEnd} options={monthOptions} />
          </div>
          <button type="button" className="rs-period-apply-btn" onClick={applyPeriod}>적용</button>
        </div>
      </div>

      <div className="rs-section rs-overview">
        <h4 className="rs-section-title"><i className="bx bx-info-circle" /> 연구 개요</h4>
        <div className="rs-overview-grid">
          <div className="rs-stat-box"><span className="rs-stat-label">분석 대상</span><span className="rs-stat-value">{analysisTarget}</span></div>
          <div className="rs-stat-box"><span className="rs-stat-label">분석 기간</span><span className="rs-stat-value">{formatMonth(startMonth)} ~ {formatMonth(endMonth)}</span></div>
          <div className="rs-stat-box"><span className="rs-stat-label">총 참여 학생(N)</span><span className="rs-stat-value">{studentStats.length}명</span></div>
          <div className="rs-stat-box"><span className="rs-stat-label">총 감정 기록 수</span><span className="rs-stat-value">{emotionData.length}건</span></div>
          <div className="rs-stat-box"><span className="rs-stat-label">사전 기간</span><span className="rs-stat-value">{descriptive.prePeriod}</span></div>
          <div className="rs-stat-box"><span className="rs-stat-label">사후 기간</span><span className="rs-stat-value">{descriptive.postPeriod}</span></div>
        </div>
      </div>

      <div className="rs-section">
        <h4 className="rs-section-title"><i className="bx bx-table" /> 1. 기술통계 요약 (Descriptive Statistics)</h4>
        <p className="rs-section-desc">주요 변수의 사전·사후 평균(M), 표준편차(SD), 중앙값(Mdn)을 비교합니다.</p>
        <div className="rs-table-wrap">
          <table className="rs-table">
            <thead>
              <tr><th rowSpan="2">변수</th><th colSpan="3">사전(Pre)</th><th colSpan="3">사후(Post)</th></tr>
              <tr><th>M</th><th>SD</th><th>Mdn</th><th>M</th><th>SD</th><th>Mdn</th></tr>
            </thead>
            <tbody><DescriptiveRows desc={descriptive} /></tbody>
          </table>
        </div>
      </div>

      <div className="rs-section">
        <h4 className="rs-section-title"><i className="bx bx-transfer-alt" /> 2. 사전-사후 대응 비교 (Paired Comparison)</h4>
        <p className="rs-section-desc">Wilcoxon 부호순위 검정(비모수)과 Cohen's d 효과크기를 산출합니다. N &lt; 30이므로 비모수 검정이 적절합니다.</p>
        <div className="rs-table-wrap">
          <table className="rs-table">
            <thead>
              <tr>
                <th>변수</th><th>사전 M(SD)</th><th>사후 M(SD)</th><th>차이 M</th>
                <th>W 통계량</th><th>p값</th><th>유의성</th><th>Cohen's d</th><th>효과크기 해석</th>
              </tr>
            </thead>
            <tbody><PrePostRows prepost={prepost} /></tbody>
          </table>
        </div>
        <div className="rs-chart-row"><div className="rs-chart-box"><ChartCanvas id="gt-prepost-chart" config={prepostConfig} /></div></div>
      </div>

      <div className="rs-section">
        <h4 className="rs-section-title"><i className="bx bx-check-double" /> 3. 참여율 및 데이터 완성도 (Response Rate)</h4>
        <p className="rs-section-desc">월별 활성 학생 수와 응답률을 보여줍니다. 연구의 내적 타당성 판단에 활용됩니다.</p>
        <div className="rs-chart-row"><div className="rs-chart-box"><ChartCanvas id="gt-participation-rate-chart" config={participationConfig} /></div></div>
      </div>

      <div className="rs-section">
        <h4 className="rs-section-title"><i className="bx bx-scatter-chart" /> 4. 변수 간 상관분석 (Correlation Matrix)</h4>
        <p className="rs-section-desc">주요 변수 간 Spearman 순위상관계수(ρ)입니다. 변수 간 관계 강도와 방향을 확인합니다.</p>
        <div className="rs-table-wrap">
          <table className="rs-table rs-corr-table">
            <thead><tr><th />{corr.labels.map((l) => <th key={l}>{l}</th>)}</tr></thead>
            <tbody><CorrRows corr={corr} /></tbody>
          </table>
        </div>
      </div>

      <div className="rs-section">
        <h4 className="rs-section-title"><i className="bx bx-trending-up" /> 5. 신뢰할 수 있는 변화 지수 (Reliable Change Index)</h4>
        <p className="rs-section-desc">개인별 변화가 측정 오차를 넘어 통계적으로 유의한지 판별합니다 (RCI ≥ 1.96: 유의한 변화, p &lt; .05).</p>
        <div className="rs-rci-summary">
          <div className="rs-rci-box improved">
            <span className="rs-rci-count">{rciResults.improved}</span>
            <span className="rs-rci-label">유의한 호전</span>
            <span className="rs-rci-pct">({studentStats.length > 0 ? Math.round((rciResults.improved / studentStats.length) * 100) : 0}%)</span>
          </div>
          <div className="rs-rci-box stable">
            <span className="rs-rci-count">{rciResults.stable}</span>
            <span className="rs-rci-label">변화 없음</span>
            <span className="rs-rci-pct">({studentStats.length > 0 ? Math.round((rciResults.stable / studentStats.length) * 100) : 0}%)</span>
          </div>
          <div className="rs-rci-box worsened">
            <span className="rs-rci-count">{rciResults.worsened}</span>
            <span className="rs-rci-label">유의한 악화</span>
            <span className="rs-rci-pct">({studentStats.length > 0 ? Math.round((rciResults.worsened / studentStats.length) * 100) : 0}%)</span>
          </div>
        </div>
        <div className="rs-chart-row"><div className="rs-chart-box"><ChartCanvas id="gt-rci-chart" config={rciConfig} /></div></div>
      </div>

      <div className="rs-section">
        <h4 className="rs-section-title"><i className="bx bx-download" /> 6. 연구용 데이터 내보내기</h4>
        <p className="rs-section-desc">SPSS, R, Excel 등에서 분석할 수 있는 학생 수준 원자료를 다운로드합니다.</p>
        <div className="rs-export-btns">
          <button
            type="button"
            className="rs-export-btn"
            onClick={() => exportResearchExcel({ selectedSchool, startMonth, endMonth, studentStats, prepost, corr, rciResults, descriptive })}
          >
            <i className="bx bxs-file-export" /> 연구용 Excel 내보내기 (원자료 + 통계표)
          </button>
        </div>
      </div>
    </div>
  );
}
