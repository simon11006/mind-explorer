import React, { useEffect, useMemo, useState } from 'react';
import {
  calcStudentLevelStats,
  calcEmotionFamilyComparison,
  calcProportionChangeSummary,
  getStudentKey,
} from '../../data/growth-trend-stats.js';
import { buildAcademicReport } from '../../data/growth-trend-report.js';
import {
  pairedNumericResult,
  partiallyOverlappingNumericResult,
  holmAdjust,
  buildBigFiveResults,
  buildBigFiveCompositionResults,
  buildBigFiveReliability,
  buildRelationshipResults,
  buildQualitativeResults,
  buildParticipationResult,
} from '../../data/research-analysis.js';
import { buildMeasurementPlan, pairedRelationshipRecords, pairedTestRecords } from '../../data/pre-post-plan.js';
import { summarizeGroupChange } from '../../data/growth-trend-summary.js';
import { MeasuredMonths, MeasurementPlanSection } from './MeasurementPlan.jsx';

const INDIVIDUAL_METRICS = [
  {
    key: 'comfortableHighRate',
    label: '편안&에너지↑',
    tabLines: ['편안&', '에너지↑'],
    description: '편안하면서 활력이 높은 감정 기록의 비율입니다.',
    unit: '%', deltaUnit: '%p',
  },
  {
    key: 'comfortableLowRate',
    label: '편안&에너지↓',
    tabLines: ['편안&', '에너지↓'],
    description: '편안하면서 에너지가 낮은 감정 기록의 비율입니다.',
    unit: '%', deltaUnit: '%p',
  },
  {
    key: 'uncomfortableHighRate',
    label: '불편&에너지↑',
    tabLines: ['불편&', '에너지↑'],
    description: '불편하면서 긴장·활성이 높은 감정 기록의 비율입니다.',
    unit: '%', deltaUnit: '%p',
  },
  {
    key: 'uncomfortableLowRate',
    label: '불편&에너지↓',
    tabLines: ['불편&', '에너지↓'],
    description: '불편하면서 에너지가 낮아진 감정 기록의 비율입니다.',
    unit: '%', deltaUnit: '%p',
  },
  {
    key: 'comfortableRate',
    label: '편안 영역',
    tabLines: ['편안', '영역'],
    description: '두 편안 영역을 합한 비율이며 좋고 나쁨을 단독으로 판정하지 않습니다.',
    unit: '%', deltaUnit: '%p',
  },
  {
    key: 'uncomfortableRate',
    label: '불편 영역',
    tabLines: ['불편', '영역'],
    description: '두 불편 영역을 합한 비율이며 교실 관찰과 함께 해석합니다.',
    unit: '%', deltaUnit: '%p',
  },
  {
    key: 'diversity',
    label: '표현 감정 종류',
    description: '해당 기간에 학생이 실제로 사용한 서로 다른 감정 단어 수입니다.',
    unit: '개', deltaUnit: '개',
  },
];

function buildRiskSignalSummary(studentStats) {
  const summarize = (period) => {
    const participants = studentStats.filter((student) => student[`has${period === 'pre' ? 'Pre' : 'Post'}`]);
    const highEnergyRepeated = participants.filter((student) => student[period].uncomfortableHighCount >= 2).length;
    const lowEnergyRepeated = participants.filter((student) => student[period].uncomfortableLowCount >= 2).length;
    const rates = participants.map((student) => student[period].highIntensityDiscomfortRate).filter(Number.isFinite);
    return {
      participants: participants.length,
      highEnergyRepeated,
      lowEnergyRepeated,
      highIntensityRate: rates.length ? rates.reduce((sum, value) => sum + value, 0) / rates.length : 0,
    };
  };
  return { pre: summarize('pre'), post: summarize('post') };
}

function formatNumber(value, signed = false) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-';
  const prefix = signed && value > 0 ? '+' : '';
  return `${prefix}${Number(value).toFixed(2)}`;
}

function formatPValue(value) {
  if (!Number.isFinite(value)) return '-';
  if (value <= 0.001) return '< .001';
  return value.toFixed(3);
}

function resultTone(result) {
  if (result.insufficient || !result.significant) return 'neutral';
  if (result.favorableChange === 'favorable') return 'positive';
  if (result.favorableChange === 'unfavorable') return 'negative';
  return 'notice';
}

function resultInterpretation(result) {
  if (result.insufficient) return `분석 불가 (대응 표본 ${result.n}명)`;
  // 검정을 아예 실시하지 않은 구간은 "유의하지 않음"이 아니다 — 유의가 나올 수 없는
  // 크기여서 판정을 보류한 것이므로, 비율 변화를 보라고 안내한다.
  if (result.testTier === 'belowMinimum') return '검정 미실시 — 비율 변화로 해석';
  if (result.nonInferential) return '추론 불가 (분산 0)';
  if (!result.significant) return '통계적으로 유의한 차이 없음';
  if (result.favorableChange === 'favorable') return '통계적으로 유의한 긍정 변화';
  if (result.favorableChange === 'unfavorable') return '통계적으로 유의한 주의 변화';
  return '통계적으로 유의한 변화';
}

// 유의성 검정과 별개로 항상 표시되는 "몇 명(몇 %) → 몇 명(몇 %)" 표.
// 인원과 비율을 같은 칸에 두어 보고서에 그대로 옮겨 적을 수 있게 한다.
function ProportionChangeTable({ caption, firstColumn, summary, data }) {
  const share = (count, rate) => (Number.isFinite(rate) ? `${count}명 (${formatNumber(rate)}%)` : `${count}명`);
  return (
    <div className="ppa-proportion-block">
      <h4>{caption}</h4>
      <p className="ppa-proportion-summary">{summary}</p>
      <div className="ppa-table-wrap">
        <table className="ppa-table ppa-compact-table ppa-proportion-table">
          <thead>
            <tr>
              <th scope="col">{firstColumn}</th>
              <th scope="col">사전</th>
              <th scope="col">사후</th>
              <th scope="col">인원 변화</th>
              <th scope="col">비율 변화</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row) => (
              <tr key={row.id}>
                <th scope="row">
                  {row.label}
                  {row.note ? <small>{row.note}</small> : null}
                </th>
                <td>{share(row.preCount, row.preRate)}</td>
                <td>{share(row.postCount, row.postRate)}</td>
                <td className={row.countDelta > 0 ? 'is-up' : row.countDelta < 0 ? 'is-down' : ''}>
                  {row.countDelta > 0 ? '+' : ''}{row.countDelta}명
                </td>
                <td className={row.rateDelta > 0 ? 'is-up' : row.rateDelta < 0 ? 'is-down' : ''}>
                  {Number.isFinite(row.rateDelta) ? `${formatNumber(row.rateDelta, true)}%p` : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PeriodField({ label, value, onChange, description }) {
  return (
    <fieldset className="ppa-period-field">
      <legend>{label}</legend>
      <label>
        <span>{description}</span>
        <input type="month" value={value} onChange={(event) => onChange(event.target.value)} />
      </label>
    </fieldset>
  );
}

function ResultRows({ results }) {
  return results.map((result) => {
    if (result.insufficient) {
      return (
        <tr key={result.key}>
          <th scope="row">{result.label}</th>
          <td>{result.n}</td>
          <td colSpan="10" className="ppa-insufficient">대응 자료가 3명 미만이어서 검정을 실시하지 않았습니다.</td>
        </tr>
      );
    }
    const tone = resultTone(result);
    return (
      <tr key={result.key} className={result.significant ? `is-${tone}` : ''}>
        <th scope="row">{result.label}</th>
        <td>{result.n}</td>
        <td>{formatNumber(result.preMean)}{Number.isFinite(result.preSD) ? ` (${formatNumber(result.preSD)})` : ''}</td>
        <td>{formatNumber(result.postMean)}{Number.isFinite(result.postSD) ? ` (${formatNumber(result.postSD)})` : ''}</td>
        <td className={result.diffMean > 0 ? 'is-up' : result.diffMean < 0 ? 'is-down' : ''}>{formatNumber(result.diffMean, true)}</td>
        <td>{Number.isFinite(result.ciLow) ? `${formatNumber(result.ciLow)} ~ ${formatNumber(result.ciHigh)}` : '-'}</td>
        <td><span className="ppa-test-name">{result.testName}</span><small>{Number.isFinite(result.W) ? `W = ${formatNumber(result.W)}` : `불일치쌍 = ${result.discordant || 0}`}</small></td>
        <td>{formatPValue(result.rawP)}</td>
        <td>{formatPValue(result.adjustedP)}</td>
        <td>{Number.isFinite(result.rankBiserial) ? <>{formatNumber(result.rankBiserial)} <small>{result.effectLabel}</small></> : '-'}</td>
        <td><span className={`ppa-result-label is-${tone}`}>{resultInterpretation(result)}</span></td>
      </tr>
    );
  });
}

function NumericAnalysisTable({ results }) {
  return (
    <div className="ppa-table-wrap">
      <table className="ppa-table ppa-research-table">
        <thead>
          <tr>
            <th scope="col">분석 지표</th>
            <th scope="col">N</th>
            <th scope="col">사전 M (SD)</th>
            <th scope="col">사후 M (SD)</th>
            <th scope="col">변화</th>
            <th scope="col">변화량 95% CI</th>
            <th scope="col">검정</th>
            <th scope="col">원 p</th>
            <th scope="col">Holm p</th>
            <th scope="col">효과크기 rᵣᵦ</th>
            <th scope="col">해석</th>
          </tr>
        </thead>
        <tbody><ResultRows results={results} /></tbody>
      </table>
    </div>
  );
}

function CompositionAnalysisTable({ results }) {
  return (
    <div className="ppa-table-wrap">
      <table className="ppa-table ppa-research-table ppa-composition-table">
        <thead>
          <tr>
            <th scope="col">분석 지표</th>
            <th scope="col">사전 N · M (SD)</th>
            <th scope="col">사후 N · M (SD)</th>
            <th scope="col">대응 / 사전만 / 사후만</th>
            <th scope="col">전체 평균 차이</th>
            <th scope="col">95% CI</th>
            <th scope="col">검정</th>
            <th scope="col">원 p</th>
            <th scope="col">Holm p</th>
            <th scope="col">효과크기 Hedges' g</th>
            <th scope="col">해석</th>
          </tr>
        </thead>
        <tbody>
          {results.map((result) => {
            if (result.insufficient) {
              return (
                <tr key={result.key}>
                  <th scope="row">{result.label}</th>
                  <td colSpan="10" className="ppa-insufficient">
                    사전과 사후 집단에 각각 2명 이상의 유효 관측이 필요합니다.
                  </td>
                </tr>
              );
            }
            const tone = resultTone(result);
            return (
              <tr key={result.key} className={result.significant ? `is-${tone}` : ''}>
                <th scope="row">{result.label}</th>
                <td>{result.preN}명 · {formatNumber(result.preMean)} ({formatNumber(result.preSD)})</td>
                <td>{result.postN}명 · {formatNumber(result.postMean)} ({formatNumber(result.postSD)})</td>
                <td>{result.pairedN} / {result.preOnlyN} / {result.postOnlyN}</td>
                <td className={result.diffMean > 0 ? 'is-up' : result.diffMean < 0 ? 'is-down' : ''}>{formatNumber(result.diffMean, true)}</td>
                <td>{Number.isFinite(result.ciLow) && Number.isFinite(result.ciHigh) ? `${formatNumber(result.ciLow)} ~ ${formatNumber(result.ciHigh)}` : '-'}</td>
                <td><span className="ppa-test-name">{result.testName}</span><small>t = {formatNumber(result.t)}, df = {formatNumber(result.df)}</small></td>
                <td>{formatPValue(result.rawP)}</td>
                <td>{formatPValue(result.adjustedP)}</td>
                <td>{formatNumber(result.hedgesG)} <small>{result.effectLabel}</small></td>
                <td><span className={`ppa-result-label is-${tone}`}>{resultInterpretation(result)}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SummaryNarrative({ validResults }) {
  const summary = summarizeGroupChange(validResults);

  if (summary.kind === 'insufficient') {
    return <p>사전·사후에 모두 참여한 학생이 부족하여 집단 변화에 대한 통계적 결론을 내릴 수 없습니다.</p>;
  }
  if (summary.kind === 'none') {
    return (
      <p>
        핵심 정서 지표에서 유의수준 α = .05를 충족하는 집단 변화는 확인되지 않았습니다.
        이는 변화가 없음을 증명하는 결과가 아니라, 현재 대응 표본과 변동성으로는 일관된 변화를 확인하기 어렵다는 뜻입니다.
      </p>
    );
  }
  if (summary.kind === 'neutral') {
    return (
      <p>
        분석한 {summary.analyzed}개 지표 중 <strong>{summary.labels.length}개</strong>({summary.labels.join(', ')})에서
        통계적으로 유의한 차이가 확인되었습니다. 증감 자체가 개선이나 악화를 뜻하지는 않으므로,
        효과크기와 영역별 인원·비율 변화, 교실 관찰을 함께 해석해야 합니다.
      </p>
    );
  }
  return (
    <p>
      핵심 정서 지표 중 <strong>{summary.favorable}개는 긍정 방향</strong>, <strong>{summary.unfavorable}개는 주의 방향</strong>의
      통계적으로 유의한 변화를 보였습니다. 유의하지 않은 지표는 {summary.stable}개이며, 효과크기와 개인별 변화 분포를 함께 해석해야 합니다.
    </p>
  );
}

export function ResearchStatsTab({
  data,
  months,
  helpers,
  isAdminMode,
  teacherInfo,
  selectedSchool,
  researchPeriod,
  onApplyResearchPeriod,
  researchPeriods,
}) {
  const {
    emotionData, worryData, relationshipData, studentData,
    personalityTests = [], sctTests = [], htpTests = [],
  } = data;
  const { formatMonth, getMonthFromDate, classifyEmotion } = helpers;
  const firstMonth = months[0] || '';
  const lastMonth = months[months.length - 1] || '';
  const [preMonth, setPreMonth] = useState(researchPeriod.researchPreStart || firstMonth);
  const [postMonth, setPostMonth] = useState(researchPeriod.researchPostStart || lastMonth);
  const [periodError, setPeriodError] = useState('');
  const [applying, setApplying] = useState(false);
  const [copied, setCopied] = useState(false);
  // 기본은 두 시점에 모두 참여한 학생만. 켜면 한 시점에만 참여한 학생(전입·전출 등)도 포함한다.
  const [includeAll, setIncludeAll] = useState(false);
  const [individualMetricKey, setIndividualMetricKey] = useState('comfortableHighRate');

  useEffect(() => {
    if (!firstMonth || !lastMonth) return;
    setPreMonth((value) => value || firstMonth);
    setPostMonth((value) => value || lastMonth);
  }, [firstMonth, lastMonth]);

  // 지정한 기준 월과 별개로, 자료마다 실제로 비교할 달을 정한다(pre-post-plan.js).
  const baseMonths = {
    pre: researchPeriods.preMonths[0] || firstMonth,
    post: researchPeriods.postMonths[researchPeriods.postMonths.length - 1] || lastMonth,
  };
  const plan = useMemo(() => buildMeasurementPlan({
    emotionData, personalityTests, relationshipData, sctTests, htpTests, students: studentData,
    preMonth: baseMonths.pre, postMonth: baseMonths.post, getMonthFromDate,
  }), [emotionData, personalityTests, relationshipData, sctTests, htpTests, studentData, baseMonths.pre, baseMonths.post, getMonthFromDate]);
  const usable = useMemo(
    () => plan.filter((item) => (includeAll ? item.preMonth : item.comparable)),
    [plan, includeAll],
  );
  // 비교할 수 있는 자료만 담긴다 — 없는 자료의 분석 칸은 표시하지 않는다.
  const sources = useMemo(() => Object.fromEntries(usable.map((item) => [item.id, item])), [usable]);

  const studentStats = useMemo(() => {
    if (!sources.emotion) return [];
    const periods = { preMonths: [sources.emotion.preMonth], postMonths: [sources.emotion.postMonth] };
    return calcStudentLevelStats(
      { emotionData, worryData, relationshipData }, periods, classifyEmotion, getMonthFromDate,
    ).filter((student) => (includeAll ? student.hasPre || student.hasPost : student.pairedEligible));
  }, [emotionData, worryData, relationshipData, sources, includeAll, classifyEmotion, getMonthFromDate]);
  const familyComparison = useMemo(() => {
    if (!sources.emotion) return null;
    const { preMonth: pre, postMonth: post, keys } = sources.emotion;
    const records = includeAll ? emotionData : emotionData.filter((record) => keys.has(getStudentKey(record)));
    return calcEmotionFamilyComparison(records, { preMonths: [pre], postMonths: [post] }, getMonthFromDate);
  }, [emotionData, sources, includeAll, getMonthFromDate]);
  const riskSignals = useMemo(
    () => (sources.emotion ? buildRiskSignalSummary(studentStats) : null),
    [sources, studentStats],
  );
  const pairedStudents = studentStats.filter((student) => student.pairedEligible);
  // 학급 단위는 N이 작아 유의성 검정만으로는 변화를 못 잡는다 — 표본 크기에 따라 적용할
  // 검정 방법을 판정하고, 유의성과 무관하게 항상 산출되는 영역별 인원·비율 변화를 함께 만든다.
  const proportionChange = useMemo(
    () => (sources.emotion ? calcProportionChangeSummary(studentStats, pairedStudents.length) : null),
    [sources, studentStats, pairedStudents.length],
  );
  const preParticipants = studentStats.filter((student) => student.hasPre).length;
  const postParticipants = studentStats.filter((student) => student.hasPost).length;
  const continuingStudents = studentStats.filter((student) => student.hasPre && student.hasPost).length;
  const preOnlyStudents = studentStats.filter((student) => student.hasPre && !student.hasPost).length;
  const postOnlyStudents = studentStats.filter((student) => !student.hasPre && student.hasPost).length;
  const observedStudents = studentStats.length;
  const individualMetric = INDIVIDUAL_METRICS.find((metric) => metric.key === individualMetricKey) || INDIVIDUAL_METRICS[0];
  const individualChanges = pairedStudents
    .filter((student) => student.pre[individualMetric.key] !== null && student.post[individualMetric.key] !== null)
    .map((student) => ({
      ...student,
      preValue: student.pre[individualMetric.key],
      postValue: student.post[individualMetric.key],
      delta: student.post[individualMetric.key] - student.pre[individualMetric.key],
    }))
    .sort((a, b) => b.delta - a.delta);
  const increasedCount = individualChanges.filter((student) => student.delta > 0).length;
  const unchangedCount = individualChanges.filter((student) => student.delta === 0).length;
  const decreasedCount = individualChanges.filter((student) => student.delta < 0).length;
  const analyses = useMemo(() => {
    const eligible = studentStats.filter((student) => student.pairedEligible);
    const pairsFor = (key) => eligible.map((student) => ({ pre: student.pre[key], post: student.post[key] }));
    const core = !sources.emotion ? [] : [
      pairedNumericResult({ key: 'comfortableHighRate', label: '편안&에너지↑ 비율(%)', family: 'core', pairs: pairsFor('comfortableHighRate') }),
      pairedNumericResult({ key: 'comfortableLowRate', label: '편안&에너지↓ 비율(%)', family: 'core', pairs: pairsFor('comfortableLowRate') }),
      pairedNumericResult({ key: 'uncomfortableHighRate', label: '불편&에너지↑ 비율(%)', family: 'core', pairs: pairsFor('uncomfortableHighRate') }),
      pairedNumericResult({ key: 'uncomfortableLowRate', label: '불편&에너지↓ 비율(%)', family: 'core', pairs: pairsFor('uncomfortableLowRate') }),
      pairedNumericResult({ key: 'comfortableRate', label: '편안 영역 비율(%)', family: 'core', pairs: pairsFor('comfortableRate') }),
      pairedNumericResult({ key: 'uncomfortableRate', label: '불편 영역 비율(%)', family: 'core', pairs: pairsFor('uncomfortableRate') }),
      pairedNumericResult({ key: 'diversity', label: '표현한 감정 종류 수', family: 'core', pairs: pairsFor('diversity') }),
    ];
    const compositionObservations = (key) => studentStats.map((student) => ({
      pre: student.pre.count >= 2 ? student.pre[key] : null,
      post: student.post.count >= 2 ? student.post[key] : null,
    }));
    const composition = !sources.emotion || !includeAll ? [] : [
      partiallyOverlappingNumericResult({ key: 'composition-comfortableHighRate', label: '편안&에너지↑ 비율(%)', family: 'composition', observations: compositionObservations('comfortableHighRate') }),
      partiallyOverlappingNumericResult({ key: 'composition-comfortableLowRate', label: '편안&에너지↓ 비율(%)', family: 'composition', observations: compositionObservations('comfortableLowRate') }),
      partiallyOverlappingNumericResult({ key: 'composition-uncomfortableHighRate', label: '불편&에너지↑ 비율(%)', family: 'composition', observations: compositionObservations('uncomfortableHighRate') }),
      partiallyOverlappingNumericResult({ key: 'composition-uncomfortableLowRate', label: '불편&에너지↓ 비율(%)', family: 'composition', observations: compositionObservations('uncomfortableLowRate') }),
      partiallyOverlappingNumericResult({ key: 'composition-comfortableRate', label: '편안 영역 비율(%)', family: 'composition', observations: compositionObservations('comfortableRate') }),
      partiallyOverlappingNumericResult({ key: 'composition-uncomfortableRate', label: '불편 영역 비율(%)', family: 'composition', observations: compositionObservations('uncomfortableRate') }),
      partiallyOverlappingNumericResult({ key: 'composition-diversity', label: '표현한 감정 종류 수', family: 'composition', observations: compositionObservations('diversity') }),
    ];
    const testsOf = (item, records) => (
      includeAll ? records : pairedTestRecords(records, item, studentData, getMonthFromDate));
    const monthsOf = (item) => ({ preMonth: item.preMonth, postMonth: item.postMonth, getMonthFromDate });
    const personalityArgs = sources.personality && {
      personalityTests: testsOf(sources.personality, personalityTests),
      students: studentData,
      ...monthsOf(sources.personality),
    };
    const personality = personalityArgs ? buildBigFiveResults(personalityArgs) : [];
    const personalityComposition = personalityArgs && includeAll ? buildBigFiveCompositionResults(personalityArgs) : [];
    const personalityReliability = personalityArgs ? buildBigFiveReliability(personalityArgs) : null;
    const process = !sources.emotion ? [] : [
      // 참여율은 명단 전체가 분모라서, 두 시점 모두 참여한 학생만 볼 때는 늘 100%가 된다.
      ...(includeAll ? [buildParticipationResult({
        students: studentData, emotionData, ...monthsOf(sources.emotion),
      })] : []),
      pairedNumericResult({ key: 'recordCount', label: '감정 기록 수(건)', family: 'process', pairs: pairsFor('count') }),
      pairedNumericResult({ key: 'worryCount', label: '고민 기록 수(건)', family: 'process', pairs: pairsFor('worry') }),
    ];
    const processComposition = !sources.emotion || !includeAll ? [] : [
      partiallyOverlappingNumericResult({ key: 'composition-recordCount', label: '감정 기록 수(건)', family: 'process-composition', observations: compositionObservations('count') }),
      partiallyOverlappingNumericResult({ key: 'composition-worryCount', label: '고민 기록 수(건)', family: 'process-composition', observations: compositionObservations('worry') }),
    ];
    holmAdjust([...core, ...personality, ...process]);
    holmAdjust(composition);
    holmAdjust(personalityComposition);
    holmAdjust(processComposition);
    return {
      core,
      composition,
      personality,
      personalityComposition,
      personalityReliability,
      process,
      processComposition,
      relationship: sources.relationship ? buildRelationshipResults({
        students: studentData,
        relationshipData: includeAll
          ? relationshipData
          : pairedRelationshipRecords(relationshipData, sources.relationship, studentData),
        ...monthsOf(sources.relationship),
      }) : null,
      // SCT와 HTP는 실시한 달이 달라 따로 계산한다.
      qualitative: {
        sct: sources.sct ? buildQualitativeResults({
          sctTests: testsOf(sources.sct, sctTests), htpTests: [], ...monthsOf(sources.sct),
        }).sct : null,
        htp: sources.htp ? buildQualitativeResults({
          sctTests: [], htpTests: testsOf(sources.htp, htpTests), ...monthsOf(sources.htp),
        }).htp : null,
      },
    };
  }, [studentStats, personalityTests, studentData, emotionData, relationshipData, sctTests, htpTests, sources, includeAll, getMonthFromDate]);
  const groupComparisons = [...analyses.composition, ...analyses.personalityComposition, ...analyses.processComposition];
  const pairedComparisons = [...analyses.core, ...analyses.personality, ...analyses.process];
  const mainComparisons = includeAll ? groupComparisons : pairedComparisons;
  // 동일 학생 분석은 표본이 작으면 검정을 하지 않는다(p 없음). 이를 '유의하지 않음'으로 세지 않는다.
  const validResults = mainComparisons
    .filter((result) => !result.insufficient && (includeAll || Number.isFinite(result.rawP)));
  const comparableCount = Math.max(0, ...usable.map((item) => item.keys.size));
  const overlapRate = Math.max(preParticipants, postParticipants)
    ? (continuingStudents / Math.max(preParticipants, postParticipants)) * 100
    : 0;
  const significantCount = validResults.filter((result) => result.significant).length;
  const pairedValidationStatus = validResults.length
    ? { tone: 'valid', label: '같은 학생 비교 가능', detail: '두 시점에 모두 자료가 있는 학생만 비교했습니다. 한 시점에만 참여한 학생과 비교할 학생이 없는 자료는 제외했습니다.' }
    : { tone: 'invalid', label: '유의성 검정 미실시', detail: '비교할 수 있는 학생이나 변화량이 적어 검정하지 않았습니다. 인원·비율 등 기술통계로 해석해 주세요.' };
  const groupValidationStatus = !sources.emotion
    ? { tone: 'valid', label: '감정 기록 외 자료만 비교', detail: '두 시점의 감정 기록이 부족하여 비교할 수 있는 검사 자료만 표시합니다.' }
    : Math.min(preParticipants, postParticipants) < 2
    ? { tone: 'invalid', label: '추론분석 불가', detail: '사전 또는 사후 집단이 2명 미만입니다. 기술통계만 해석할 수 있습니다.' }
    : preOnlyStudents || postOnlyStudents
      ? { tone: 'valid', label: '구성 변동 반영 완료', detail: `사전만 관측 ${preOnlyStudents}명과 사후만 관측 ${postOnlyStudents}명을 제외하지 않고 집단 분석에 포함했습니다.` }
      : { tone: 'valid', label: '집단 비교 가능', detail: '두 시점의 학급 전체 자료를 사용했으며, 반복 관측의 상관을 검정에 반영했습니다.' };
  const validationStatus = includeAll ? groupValidationStatus : pairedValidationStatus;
  const analysisTarget = (!isAdminMode && teacherInfo?.grade && teacherInfo?.class)
    ? `${selectedSchool} ${teacherInfo.grade}학년 ${teacherInfo.class}반`
    : selectedSchool;
  const prePeriod = baseMonths.pre ? formatMonth(baseMonths.pre) : '-';
  const postPeriod = baseMonths.post ? formatMonth(baseMonths.post) : '-';
  const academicReport = useMemo(() => buildAcademicReport({
    analysisTarget,
    prePeriod,
    postPeriod,
    totalStudents: observedStudents,
    preParticipants,
    postParticipants,
    pairedN: pairedStudents.length,
    preOnlyN: preOnlyStudents,
    postOnlyN: postOnlyStudents,
    coverage: overlapRate,
    comparisons: mainComparisons,
    pairedComparisons,
    relationship: analyses.relationship,
    qualitative: analyses.qualitative,
    reliability: analyses.personalityReliability,
    familyComparison,
    riskSignals,
    proportionChange,
    pairedOnly: !includeAll,
    measurementPlan: usable,
  }), [analysisTarget, prePeriod, postPeriod, includeAll, usable, observedStudents, preParticipants, postParticipants, pairedStudents.length, preOnlyStudents, postOnlyStudents, overlapRate, mainComparisons, pairedComparisons, analyses, familyComparison, riskSignals, proportionChange]);

  async function copyAcademicReport() {
    try {
      await navigator.clipboard.writeText(academicReport.fullText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      console.warn('보고서 문안을 복사하지 못했습니다.', error);
    }
  }

  async function applyPeriod() {
    if (!preMonth || !postMonth) {
      setPeriodError('사전 월과 사후 월을 모두 선택해 주세요.');
      return;
    }
    if (preMonth >= postMonth) {
      setPeriodError('사전 월은 사후 월보다 앞선 시점이어야 합니다.');
      return;
    }
    setPeriodError('');
    setApplying(true);
    await onApplyResearchPeriod({
      researchPreStart: preMonth,
      researchPreEnd: preMonth,
      researchPostStart: postMonth,
      researchPostEnd: postMonth,
    });
    setApplying(false);
  }

  return (
    <div className="prepost-analysis-report">
      <section className="ppa-period-panel" aria-labelledby="ppa-period-title">
        <div className="ppa-section-heading">
          <div>
            <span className="ppa-kicker">분석 설계</span>
            <h3 id="ppa-period-title">사전·사후 측정 월 지정</h3>
            <p>비교할 기준 월을 지정합니다. 전체 학생의 80% 이상이 참여한 달 중 사전은 기준 월 이후, 사후는 기준 월 이전의 가장 가까운 달을 찾아 표기합니다.</p>
          </div>
          <button type="button" className="ppa-run-button" onClick={applyPeriod} disabled={applying}>
            <i className="bx bx-play-circle" /> {applying ? '분석 중' : '분석 실행'}
          </button>
        </div>
        <div className="ppa-period-grid">
          <PeriodField label="사전 측정(Pre)" value={preMonth} onChange={setPreMonth} description="기준 시점" />
          <i className="bx bx-right-arrow-alt ppa-period-arrow" aria-hidden="true" />
          <PeriodField label="사후 측정(Post)" value={postMonth} onChange={setPostMonth} description="비교 시점" />
        </div>
        <label className="ppa-include-all">
          <input type="checkbox" checked={includeAll} onChange={(event) => setIncludeAll(event.target.checked)} />
          한 시점에만 참여한 학생도 포함(전입·전출 포함 학급 전체 분석)
        </label>
        {periodError ? <p className="ppa-period-error" role="alert">{periodError}</p> : null}
      </section>

      {!usable.length ? (
        <section className="ppa-empty">
          <i className="bx bx-data" />
          <h3>{includeAll ? '선택한 기간에 비교할 두 시점의 자료가 없습니다.' : '두 시점에 모두 비교할 수 있는 학생이 없습니다.'}</h3>
          <p>사전·사후 기간을 넓혀서 다시 지정해 주세요.</p>
        </section>
      ) : (
        <>
          <section className="ppa-report-header">
            <div>
              <span className="ppa-kicker">통계 분석 보고서</span>
              <h3>{analysisTarget || '학급'} 사전·사후 변화 분석</h3>
              <p>기준 월: {prePeriod} 대비 {postPeriod} · 실제 측정 월은 자료별로 표기</p>
            </div>
            <dl className="ppa-report-meta">
              <div><dt>주 분석 단위</dt><dd>{includeAll ? '시점별 학급 전체 집단' : '두 시점 모두 참여한 학생'}</dd></div>
              <div><dt>검정 방법</dt><dd>{includeAll ? '표본 중첩 구조별 자동 적용' : '표본 크기별 Wilcoxon 부호순위'}</dd></div>
              <div><dt>다중비교</dt><dd>Holm 보정 · α = .05</dd></div>
            </dl>
          </section>

          <section className="ppa-summary" aria-label="분석 요약">
            <div className="ppa-summary-metrics">
              {includeAll ? (
                <>
                  <div><span>사전 집단</span><strong>{preParticipants}명</strong><small>감정 기록 학생</small></div>
                  <div><span>사후 집단</span><strong>{postParticipants}명</strong><small>감정 기록 학생</small></div>
                  <div><span>집단 구성</span><strong>{continuingStudents}명 중첩</strong><small>사후 신규 {postOnlyStudents}명 · 사전만 {preOnlyStudents}명</small></div>
                </>
              ) : (
                <>
                  <div><span>비교 학생</span><strong>{sources.emotion ? pairedStudents.length : comparableCount}명</strong><small>{sources.emotion ? '감정 기록 기준' : '가장 많은 자료 기준'}</small></div>
                  <div><span>비교 가능한 자료</span><strong>{usable.length}종</strong><small>전체 {plan.length}종 중</small></div>
                  <div><span>검정한 지표</span><strong>{validResults.length}개</strong><small>나머지는 기술통계로 해석</small></div>
                </>
              )}
              <div><span>유의한 변화</span><strong>{significantCount}개</strong><small>p &lt; .05 기준 · {validResults.length}개 지표 분석</small></div>
            </div>
            <div className={`ppa-validation-status is-${validationStatus.tone}`}>
              <strong><i className="bx bx-check-shield" /> 자료 검증 결과: {validationStatus.label}</strong>
              <span>{validationStatus.detail}</span>
            </div>
            <div className="ppa-summary-narrative">
              <h4><i className="bx bx-message-square-detail" /> 핵심 결론</h4>
              <SummaryNarrative validResults={validResults} />
            </div>
          </section>

          <MeasurementPlanSection
            plan={plan}
            usable={usable}
            preMonth={baseMonths.pre}
            postMonth={baseMonths.post}
            formatMonth={formatMonth}
          />

          {sources.emotion ? (
            <section className="ppa-section">
              <div className="ppa-section-heading compact">
                <div>
                  <span className="ppa-kicker">{includeAll ? '주 분석 · 학급 전체' : '주 분석 · 같은 학생'}</span>
                  <h3>{includeAll ? '학급 집단 4영역 정서 변화' : '4영역 정서 변화'}</h3>
                  <p>{includeAll ? '사전과 사후에 측정된 학생을 모두' : '두 달 모두 감정을 2건 이상 기록한 학생만'} 포함하여 편안·불편과 에너지 수준을 함께 반영한 4영역 구성비를 비교합니다.</p>
                  <MeasuredMonths item={sources.emotion} formatMonth={formatMonth} />
                </div>
              </div>
              {includeAll ? (
                <>
                  <div className="ppa-composition-note">
                    <strong><i className="bx bx-group" /> 전입·전출 학생을 제외하지 않습니다</strong>
                    <p>사전 {preParticipants}명과 사후 {postParticipants}명의 자료를 모두 사용합니다. 두 시점에 참여한 {continuingStudents}명의 반복측정 상관은 반영하고, 사후 신규 {postOnlyStudents}명과 사전만 관측된 {preOnlyStudents}명도 각 시점 집단에 포함합니다.</p>
                  </div>
                  <CompositionAnalysisTable results={analyses.composition} />
                </>
              ) : <NumericAnalysisTable results={analyses.core} />}
              <p className="ppa-interpretation-note">
                <i className="bx bx-info-circle" /> 각 영역의 증감은 그 자체로 개선이나 악화를 뜻하지 않습니다. 불편 영역은 긴장·활성과 위축·저에너지 신호를 구분하여 교실 관찰과 함께 해석합니다.
              </p>
            </section>
          ) : null}

          {sources.emotion ? (
            <section className="ppa-section">
              <div className="ppa-section-heading compact">
                <div>
                  <span className="ppa-kicker">기술통계 · 실제 사용 어휘</span>
                  <h3>감정 가족 구성 변화</h3>
                  <p>54개 전체 어휘를 사용했다고 가정하지 않고, 실제 측정한 두 달에 기록된 감정 단어만 가족별로 집계합니다.</p>
                  <MeasuredMonths item={sources.emotion} formatMonth={formatMonth} />
                </div>
              </div>
              <div className="ppa-vocabulary-summary">
                <div><span>사전 실제 기록 어휘</span><strong>{familyComparison.pre.vocabularyCount}개</strong><small>총 {familyComparison.pre.total}건</small></div>
                <div><span>사후 실제 기록 어휘</span><strong>{familyComparison.post.vocabularyCount}개</strong><small>총 {familyComparison.post.total}건</small></div>
              </div>
              <div className="ppa-table-wrap">
                <table className="ppa-table ppa-compact-table ppa-family-table">
                  <thead><tr><th>감정 가족</th><th>사전</th><th>사후</th><th>비율 변화</th></tr></thead>
                  <tbody>{familyComparison.rows.map((row) => {
                    const delta = row.postRate - row.preRate;
                    return (
                      <tr key={row.key}>
                        <th scope="row">{row.label}</th>
                        <td>{row.preCount}건 · {formatNumber(row.preRate)}%</td>
                        <td>{row.postCount}건 · {formatNumber(row.postRate)}%</td>
                        <td className={delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : ''}>{formatNumber(delta, true)}%p</td>
                      </tr>
                    );
                  })}</tbody>
                </table>
              </div>
              <p className="ppa-interpretation-note">감정 가족은 기록 건수 기반 기술통계이며, 학생별 반복 기록의 상관 때문에 별도의 p값을 부여하지 않습니다.</p>
            </section>
          ) : null}

          {sources.emotion ? (
            <section className="ppa-section">
              <div className="ppa-section-heading compact">
                <div>
                  <span className="ppa-kicker">비율 변화 · 소표본 대응</span>
                  <h3>영역별 인원·비율 변화</h3>
                  <p>학급 단위는 인원이 적어 유의성 검정만으로는 변화를 잡아내기 어렵습니다. 각 영역에 몇 명(몇 %)이 있었고 사후에 어떻게 바뀌었는지를 그대로 확인해 보고서에 옮겨 쓸 수 있습니다.</p>
                  <MeasuredMonths item={sources.emotion} formatMonth={formatMonth} />
                </div>
              </div>
              <div className={`ppa-readiness is-${proportionChange.readiness.level}`}>
                <div className="ppa-readiness-head">
                  <strong>{proportionChange.readiness.label}</strong>
                  <span>대응 표본 {proportionChange.readiness.n}명</span>
                </div>
                <p className="ppa-readiness-method">적용 방법: {proportionChange.readiness.method} — {proportionChange.readiness.methodNote}</p>
                <p className="ppa-readiness-detail">{proportionChange.readiness.detail}</p>
              </div>
              <ProportionChangeTable
                caption="주 영역 분포"
                firstColumn="주 영역"
                summary={`학생별로 기록 비율이 가장 높은 영역으로 분류했습니다. 사전 ${proportionChange.dominantArea.preTotal}명 · 사후 ${proportionChange.dominantArea.postTotal}명 기준입니다.`}
                data={proportionChange.dominantArea}
              />
              <ProportionChangeTable
                caption="편안 영역 비율 구간"
                firstColumn="구간"
                summary={`편안 영역 비율을 70/50/30% 절단점으로 나눴습니다. 사전 ${proportionChange.comfortBand.preTotal}명 · 사후 ${proportionChange.comfortBand.postTotal}명 기준입니다.`}
                data={proportionChange.comfortBand}
              />
              <p className="ppa-interpretation-note">
                {includeAll
                  ? '분모는 각 시점에 감정 기록이 있는 학생 수입니다. 전입·전출로 두 시점의 구성이 달라질 수 있으므로 개인의 변화가 아니라 시점별 분포 차이로 읽어주세요.'
                  : '분모는 두 시점에 모두 감정 기록이 2건 이상 있는 같은 학생 수입니다.'}
              </p>
            </section>
          ) : null}

          {sources.emotion ? (
            <section className="ppa-section">
              <div className="ppa-section-heading compact">
                <div>
                  <span className="ppa-kicker">관찰 지원 지표</span>
                  <h3>반복 불편 정서 신호 변화</h3>
                  <p>진단이나 위험 판정이 아니라, 교사가 추가로 살펴볼 학생이 있는지 확인하기 위한 집단 수준의 보조 지표입니다.</p>
                  <MeasuredMonths item={sources.emotion} formatMonth={formatMonth} />
                </div>
              </div>
              <div className="ppa-risk-signal-grid">
                <div>
                  <span>불편&에너지↑ 2회 이상</span>
                  <strong>{riskSignals.pre.highEnergyRepeated}명 → {riskSignals.post.highEnergyRepeated}명</strong>
                  <small>갈등·긴장·과도한 활성 가능성 확인</small>
                </div>
                <div>
                  <span>불편&에너지↓ 2회 이상</span>
                  <strong>{riskSignals.pre.lowEnergyRepeated}명 → {riskSignals.post.lowEnergyRepeated}명</strong>
                  <small>피로·위축·의욕 저하 가능성 확인</small>
                </div>
                <div>
                  <span>강도 4~5 불편 기록 평균 비율</span>
                  <strong>{formatNumber(riskSignals.pre.highIntensityRate)}% → {formatNumber(riskSignals.post.highIntensityRate)}%</strong>
                  <small>학생별 비율의 집단 평균</small>
                </div>
              </div>
            </section>
          ) : null}

          {includeAll && sources.emotion ? (
            <section className="ppa-section">
              <div className="ppa-section-heading compact">
                <div>
                  <span className="ppa-kicker">보조 분석 · 지속 재학생</span>
                  <h3>동일 학생 개인 내 변화</h3>
                  <p>두 시점에 모두 유효한 기록이 있는 {pairedStudents.length}명의 4영역 변화를 별도로 확인합니다. 학급 전체 결론은 위의 주 집단 분석을 기준으로 합니다.</p>
                  <MeasuredMonths item={sources.emotion} formatMonth={formatMonth} />
                </div>
              </div>
              <div className="ppa-composition-note">
                <strong><i className="bx bx-info-circle" /> 참고 분석으로만 해석</strong>
                <p>이 표는 지속 재학생의 개인 내 변화 방향을 보여주지만 전입·전출 학생을 포함하지 않습니다. 따라서 실제 학급 구성 전체를 대표하는 주 결과로 사용하지 않습니다.</p>
              </div>
              <NumericAnalysisTable results={analyses.core} />
            </section>
          ) : null}

          {sources.personality ? (
            <section className="ppa-section">
              <div className="ppa-section-heading compact">
                <div>
                  <span className="ppa-kicker">심리검사</span>
                  <h3>Big Five 5요인 비교</h3>
                  <p>{includeAll ? '각 시점에 성격검사를 실시한 학생 전체' : '두 시점에 모두 성격검사를 실시한 학생'}의 5요인 평균을 비교합니다. 점수의 증감은 개선·악화를 뜻하지 않으며 탐색적으로 해석합니다.</p>
                  <MeasuredMonths item={sources.personality} formatMonth={formatMonth} />
                </div>
              </div>
              {includeAll
                ? <CompositionAnalysisTable results={analyses.personalityComposition} />
                : <NumericAnalysisTable results={analyses.personality} />}
              {includeAll && analyses.personality.some((result) => !result.insufficient) ? (
                <div className="ppa-secondary-analysis">
                  <h4>지속 재학생 Big Five 참고 분석</h4>
                  <p>두 시점에 모두 검사한 동일 학생의 개인 내 변화입니다. 학급 전체의 성격 특성 차이는 위 집단 비교를 기준으로 해석합니다.</p>
                  <NumericAnalysisTable results={analyses.personality} />
                </div>
              ) : null}
              <div className="ppa-reliability-block">
                <h4>척도 내적 일관성</h4>
                <p>Cronbach’s α는 해당 월에 전체 문항 응답이 완전하게 저장된 학생이 3명 이상이고 총점 분산이 있을 때만 산출합니다(문항 구성이 같은 검사 버전끼리만 계산).</p>
                <div className="ppa-table-wrap">
                  <table className="ppa-table ppa-compact-table">
                    <thead><tr><th>영역</th><th>사전 α</th><th>사후 α</th><th>유효 응답 N</th></tr></thead>
                    <tbody>{(analyses.personalityReliability || []).map((row) => (
                      <tr key={row.key}>
                        <th scope="row">{row.label}</th>
                        <td>{Number.isFinite(row.preAlpha) ? formatNumber(row.preAlpha) : '산출 불가'}</td>
                        <td>{Number.isFinite(row.postAlpha) ? formatNumber(row.postAlpha) : '산출 불가'}</td>
                        <td>{row.preN} / {row.postN}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            </section>
          ) : null}

          {sources.relationship ? (
            <section className="ppa-section">
              <div className="ppa-section-heading compact">
                <div>
                  <span className="ppa-kicker">교우관계</span>
                  <h3>학급 관계망 사전·사후 변화</h3>
                  <p>관계망은 학생 간 값이 독립적이지 않으므로 학급 네트워크의 기술적 변화로 제시하며 p값을 부여하지 않습니다.</p>
                  <MeasuredMonths item={sources.relationship} formatMonth={formatMonth} />
                </div>
              </div>
              <div className="ppa-table-wrap">
                <table className="ppa-table ppa-compact-table">
                  <thead><tr><th>관계망 지표</th><th>사전</th><th>사후</th><th>변화</th><th>해석</th></tr></thead>
                  <tbody>
                    {analyses.relationship.rows.map((row) => (
                      <tr key={row.key}>
                        <th scope="row">{row.label}</th>
                        <td>{formatNumber(row.pre)}{row.unit}</td>
                        <td>{formatNumber(row.post)}{row.unit}</td>
                        <td className={row.delta > 0 ? 'is-up' : row.delta < 0 ? 'is-down' : ''}>{formatNumber(row.delta, true)}{row.unit}</td>
                        <td>{row.delta === 0 ? '변화 없음' : row.delta > 0 ? '증가' : '감소'} · 교실 관찰과 함께 해석</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {sources.emotion ? (
            <section className="ppa-section">
              <div className="ppa-section-heading compact">
                <div>
                  <span className="ppa-kicker">과정지표</span>
                  <h3>기록 행동 변화</h3>
                  <p>{includeAll ? '각 시점의 유효 참여 학생 전체를' : '두 시점에 모두 참여한 학생을'} 대상으로 감정 기록 수와 고민 기록 수의 차이를 분석합니다.</p>
                  <MeasuredMonths item={sources.emotion} formatMonth={formatMonth} />
                </div>
              </div>
              {includeAll
                ? <CompositionAnalysisTable results={analyses.processComposition} />
                : <NumericAnalysisTable results={analyses.process} />}
            </section>
          ) : null}

          {sources.sct || sources.htp ? (
            <section className="ppa-section ppa-qualitative-section">
              <div className="ppa-section-heading compact">
                <div>
                  <span className="ppa-kicker">질적 자료</span>
                  <h3>{[sources.sct && 'SCT', sources.htp && 'HTP'].filter(Boolean).join('·')} 사전·사후 자료 비교</h3>
                  <p>표준화 점수가 없는 검사이므로 통계적 우열을 산출하지 않고, 저장된 분류와 분석 가능 자료를 비교합니다.</p>
                </div>
              </div>
              <div className="ppa-qualitative-grid">
                {sources.sct ? (
                  <div>
                    <h4>생각 탐험수첩(SCT)</h4>
                    <MeasuredMonths item={sources.sct} formatMonth={formatMonth} />
                    <p>검사 자료: 사전 {analyses.qualitative.sct.preCount}건 · 사후 {analyses.qualitative.sct.postCount}건</p>
                    <table className="ppa-table ppa-compact-table">
                      <thead><tr><th>영역</th><th>사전 분류</th><th>사후 분류</th></tr></thead>
                      <tbody>{analyses.qualitative.sct.domains.map((domain) => <tr key={domain.key}><th>{domain.label}</th><td>{domain.pre}</td><td>{domain.post}</td></tr>)}</tbody>
                    </table>
                  </div>
                ) : null}
                {sources.htp ? (
                  <div>
                    <h4>마음 그림여행(HTP)</h4>
                    <MeasuredMonths item={sources.htp} formatMonth={formatMonth} />
                    <p>검사 자료: 사전 {analyses.qualitative.htp.preCount}건 · 사후 {analyses.qualitative.htp.postCount}건</p>
                    <dl className="ppa-quality-summary">
                      <div><dt>분석문 보유</dt><dd>사전 {analyses.qualitative.htp.preAnalyzed}건 · 사후 {analyses.qualitative.htp.postAnalyzed}건</dd></div>
                      <div><dt>분석 원칙</dt><dd>그림과 서술의 반복 주제는 훈련된 평가자의 코딩과 원자료 검토가 필요합니다.</dd></div>
                      <div><dt>통계 처리</dt><dd>표준화 채점값이 없어 효과크기와 p값을 산출하지 않습니다.</dd></div>
                    </dl>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}

          <section className="ppa-section ppa-paper-section" aria-labelledby="ppa-paper-title">
            <div className="ppa-section-heading compact ppa-paper-toolbar">
              <div>
                <span className="ppa-kicker">보고서 작성 지원</span>
                <h3 id="ppa-paper-title">논문·사례연구 보고서용 결과 서술</h3>
                <p>현재 분석값을 반영한 문안입니다. 연구 맥락과 대상자 특성은 실제 연구 설계에 맞게 보완해 주세요.</p>
              </div>
              <button type="button" className="ppa-copy-button" onClick={copyAcademicReport}>
                <i className={`bx ${copied ? 'bx-check' : 'bx-copy'}`} /> {copied ? '복사됨' : '전체 문안 복사'}
              </button>
            </div>
            <div className="ppa-paper-content">
              <article className="ppa-paper-block">
                <h4>연구방법</h4>
                <p>{academicReport.method}</p>
              </article>
              <article className="ppa-paper-block">
                <h4>자료 검증</h4>
                <p>{academicReport.validation}</p>
              </article>
              {academicReport.resultParagraphs.length ? <article className="ppa-paper-block ppa-paper-results">
                <h4>{includeAll ? '집단' : '동일 학생'} 사전·사후 결과</h4>
                <div>
                  {academicReport.resultParagraphs.map((paragraph, index) => <p key={mainComparisons[index].key}>{paragraph}</p>)}
                </div>
              </article> : null}
              {academicReport.pairedText ? <article className="ppa-paper-block">
                <h4>지속 재학생 참고 분석</h4>
                <p className="ppa-preserve-lines">{academicReport.pairedText}</p>
              </article> : null}
              {academicReport.emotionFamilyText ? <article className="ppa-paper-block">
                <h4>감정 가족 변화</h4>
                <p>{academicReport.emotionFamilyText}</p>
              </article> : null}
              {academicReport.riskSignalText ? <article className="ppa-paper-block">
                <h4>관찰 지원 지표</h4>
                <p>{academicReport.riskSignalText}</p>
              </article> : null}
              {academicReport.relationshipText ? <article className="ppa-paper-block">
                <h4>교우관계 변화</h4>
                <p>{academicReport.relationshipText}</p>
              </article> : null}
              {academicReport.qualitativeText ? <article className="ppa-paper-block">
                <h4>질적 검사자료</h4>
                <p>{academicReport.qualitativeText}</p>
              </article> : null}
              {academicReport.reliabilityText ? <article className="ppa-paper-block">
                <h4>척도 신뢰도</h4>
                <p>{academicReport.reliabilityText}</p>
              </article> : null}
              <article className="ppa-paper-block">
                <h4>연구의 제한점</h4>
                <p>{academicReport.limitations}</p>
              </article>
            </div>
          </section>

          {pairedStudents.length ? (
            <section className="ppa-section ppa-individual-section">
              <div className="ppa-section-heading compact">
                <div>
                  <span className="ppa-kicker">학생별 참고 자료</span>
                  <h3>동일 학생별 {individualMetric.label} 변화</h3>
                  <p>{individualMetric.description} 개인별 수치는 임상적 개선이나 악화를 판정하는 지표가 아닙니다.</p>
                  <MeasuredMonths item={sources.emotion} formatMonth={formatMonth} />
                </div>
                <div className="ppa-individual-tools">
                  <div className="ppa-metric-switch" role="group" aria-label="개인 수준 분석 지표 선택">
                    {INDIVIDUAL_METRICS.map((metric) => (
                      <button
                        key={metric.key}
                        type="button"
                        className={metric.key === individualMetric.key ? 'is-active' : ''}
                        aria-pressed={metric.key === individualMetric.key}
                        onClick={() => setIndividualMetricKey(metric.key)}
                      >
                        {metric.tabLines ? metric.tabLines.map((line, index) => (
                          <React.Fragment key={line}>
                            {index > 0 ? <br /> : null}
                            {line}
                          </React.Fragment>
                        )) : metric.label}
                      </button>
                    ))}
                  </div>
                  <div className="ppa-direction-summary" aria-label="개인별 변화 분포">
                    <span className="is-up">증가 {increasedCount}명</span>
                    <span>동일 {unchangedCount}명</span>
                    <span className="is-down">감소 {decreasedCount}명</span>
                  </div>
                </div>
              </div>
              <div className="ppa-table-wrap ppa-student-table-wrap">
                <table className="ppa-table ppa-student-table">
                  <thead><tr><th>학생</th><th>사전</th><th>사후</th><th>변화</th><th>방향</th></tr></thead>
                  <tbody>
                    {individualChanges.map((student) => (
                      <tr key={student.key}>
                        <th scope="row">{student.name}</th>
                        <td>{formatNumber(student.preValue)}{individualMetric.unit}</td>
                        <td>{formatNumber(student.postValue)}{individualMetric.unit}</td>
                        <td>{formatNumber(student.delta, true)}{individualMetric.deltaUnit}</td>
                        <td><span className={`ppa-direction is-${student.delta > 0 ? 'up' : student.delta < 0 ? 'down' : 'neutral'}`}>{student.delta > 0 ? '증가' : student.delta < 0 ? '감소' : '동일'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <section className="ppa-method-section">
            <h3><i className="bx bx-shield-quarter" /> 분석 기준과 해석 유의사항</h3>
            <ul>
              <li>자료별로 현재 명단의 80% 이상이 참여한 달 중 기준 월에 가장 가까운 달을 사용하고, 그런 달이 없으면 비교할 수 있는 가장 가까운 달을 사용했습니다.</li>
              <li>{includeAll
                ? '주 분석에는 실제 측정 월에 감정 기록이 2건 이상 있는 학생을 시점별 학급 집단으로 각각 포함했습니다.'
                : '두 시점에 모두 자료가 있는 학생만 비교했습니다. 감정 기록은 두 달 모두 2건 이상 있는 학생만 포함했습니다.'}</li>
              <li>감정 기록은 편안·불편과 에너지 수준을 함께 반영한 4영역 비율로 산출하며, 영역의 증감을 개선·악화로 단정하지 않습니다.</li>
              <li>{includeAll
                ? '전입·전출 학생을 제외하지 않으며, 표본의 중첩 구조에 따라 부분중첩·독립·대응 t 검정을 자동 적용합니다.'
                : '표본 크기에 따라 정확 Wilcoxon 부호순위 검정이나 정규근사를 적용하며, 표본이 너무 작으면 검정하지 않습니다.'}</li>
              <li>다중 수치지표의 가족wise 오류율을 관리하기 위해 Holm 보정 p값을 최종 유의성 판단에 사용했습니다.</li>
              <li>{includeAll
                ? "주 분석의 Hedges' g는 0.20 전후 작음, 0.50 전후 중간, 0.80 이상 큰 차이의 참고 기준으로 해석합니다."
                : '효과크기 rᵣᵦ는 절댓값 0.10 이상 작음, 0.30 이상 중간, 0.50 이상 큰 변화의 참고 기준으로 해석합니다.'}</li>
              <li>{includeAll
                ? '집단 구성 변화와 시점 효과가 함께 반영되므로 결과는 개인의 평균 성장이나 교육활동의 인과효과를 뜻하지 않습니다.'
                : '비교집단이 없으므로 교육활동의 인과효과를 뜻하지 않으며, 한 시점에만 참여한 학생의 변화는 반영되지 않습니다.'}</li>
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
