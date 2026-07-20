import React, { useEffect, useMemo, useState } from 'react';
import { EMOTION_QUADRANTS, quadrantMeta } from '../../data/emotion-analysis-v2.js';
import { EmotionLineChart, QuadrantComparisonBars } from './EmotionAnalysisCharts.jsx';
import { useTeacherEmotionAnalysis } from './useTeacherEmotionAnalysis.js';
import './teacher-analysis.css';

const FILTER_SCOPE = { school: '', grade: '', class: '', needsFilter: true };
const PERIODS = [
  { value: 4, label: '최근 4주' },
  { value: 8, label: '최근 8주' },
  { value: 13, label: '최근 3개월' },
  { value: 26, label: '최근 6개월' },
  { value: 'all', label: '전체' },
];

const PROFILE_STATUS_GUIDE = {
  priority: {
    label: '우선 확인',
    description: '최근 2주에 강도 4~5의 불편 정서가 2회 이상이거나, 불편 영역이 65% 이상이면서 이전보다 20%p 이상 증가한 경우입니다. 위험을 단정하지 않고 먼저 개별 확인합니다.',
  },
  watch: {
    label: '변화 관찰',
    description: '최근 불편 영역이 이전보다 15%p 이상 증가했거나, 기존 기록이 있던 학생의 최근 기록 공백이 7일 이상인 경우입니다. 일시적인 변화인지 이어지는지 살펴봅니다.',
  },
  insufficient: {
    label: '자료 확인',
    description: '전체 비교 기록이 3회 미만이거나 이전 4주 또는 최근 2주 기록이 없는 경우입니다. 위험 분류가 아니며 전입, 결석, 미참여 여부를 먼저 확인합니다.',
  },
  stable: {
    label: '안정',
    description: '비교 기록이 충분하고 우선 확인·변화 관찰 기준에 해당하지 않는 경우입니다. 어려움이 전혀 없다는 뜻은 아니므로 교실 관찰과 함께 봅니다.',
  },
};

function signed(value, suffix = '%p') {
  const number = Number(value) || 0;
  return `${number > 0 ? '+' : ''}${number.toFixed(1)}${suffix}`;
}
function MetricCard({ label, value, detail, tone = 'teal' }) {
  return (
    <div className={`tea-metric tea-metric--${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

function SectionTitle({ children, note }) {
  return (
    <div className="tea-section-title">
      <h3>{children}</h3>
      {note ? <p>{note}</p> : null}
    </div>
  );
}

function ProfileStatus({ profile }) {
  const guide = PROFILE_STATUS_GUIDE[profile.status.id];
  return (
    <span className="tea-status-help" tabIndex="0">
      <span className={`tea-status tea-status--${profile.status.id}`}>{profile.status.label}</span>
      <span className="tea-status-tooltip" role="tooltip"><strong>{guide?.label}</strong>{guide?.description}</span>
    </span>
  );
}

function EmptyState({ children }) {
  return <div className="tea-empty-state">{children}</div>;
}

function StudentDetail({ profile }) {
  if (!profile) return <EmptyState>학생을 선택하면 개인 변화가 표시됩니다.</EmptyState>;
  const delta = profile.status.uncomfortableDelta;
  const supportText = profile.status.id === 'priority'
    ? '최근 강한 불편 정서가 반복되었습니다. 공개적인 질문보다 짧은 개별 확인으로 현재 상황과 지속 기간을 먼저 살펴보세요.'
    : profile.status.id === 'watch'
      ? '변화가 일시적인지 이어지는지 다음 기록과 교실 관찰을 함께 확인하세요.'
      : profile.status.id === 'insufficient'
        ? '기록 부족은 위험 신호와 다릅니다. 참여 여부와 전입 시점 등을 확인한 뒤 판단하세요.'
        : '현재는 개인의 평소 범위 안에 있습니다. 안정적으로 이어지는 강점과 표현 방식을 인정해 주세요.';
  return (
    <div className="tea-student-detail">
      <div className="tea-student-detail-head">
        <div>
          <span>{profile.number}번</span>
          <h4>{profile.name}</h4>
        </div>
        <ProfileStatus profile={profile} />
      </div>
      <QuadrantComparisonBars baseline={profile.baseline} recent={profile.recent} periods={profile.comparisonPeriods} />
      <div className="tea-person-summary">
        <div><span>불편 영역 변화</span><strong className={delta > 0 ? 'is-up' : ''}>{signed(delta)}</strong></div>
        <div><span>강도 4~5 불편 기록</span><strong>{profile.status.highIntensity}회</strong></div>
        <div><span>최근 기록일</span><strong>{profile.lastRecordDate || '기록 없음'}</strong></div>
      </div>
      <div className="tea-word-row">
        <span>최근 자주 기록한 감정</span>
        <div>{profile.topRecentWords.length ? profile.topRecentWords.map((word) => <b key={word.name}>{word.icon} {word.name} {word.count}</b>) : <em>기록 없음</em>}</div>
      </div>
      <div className="tea-support-note">
        <strong>교사 확인 제안</strong>
        <p>{supportText}</p>
      </div>
    </div>
  );
}

export function TeacherAnalysisView({ needsFilter = false, scope, source }) {
  const [periodWeeks, setPeriodWeeks] = useState(8);
  const [trendMode, setTrendMode] = useState('quadrants');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState('');
  const analysisState = useTeacherEmotionAnalysis({
    scope: needsFilter ? FILTER_SCOPE : scope,
    periodWeeks,
    source,
  });
  const analysis = analysisState.analysis;

  useEffect(() => {
    if (!analysis?.profiles?.length) return;
    if (!analysis.profiles.some((profile) => profile.id === selectedId)) {
      setSelectedId(analysis.profiles[0].id);
    }
  }, [analysis, selectedId]);

  const visibleProfiles = useMemo(() => {
    const profiles = analysis?.profiles || [];
    return statusFilter === 'all' ? profiles : profiles.filter((profile) => profile.status.id === statusFilter);
  }, [analysis, statusFilter]);
  const selectedProfile = analysis?.profiles?.find((profile) => profile.id === selectedId) || visibleProfiles[0];

  if (analysisState.status === 'needs-filter') {
    return (
      <div className="teacher-emotion-analysis">
        <div className="tea-filter-empty">
          <h2>감정 분석</h2>
          <p>학교, 학년, 반을 선택하면 학급의 감정 변화가 표시됩니다.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="teacher-emotion-analysis">
      <header className="tea-header teacher-header-unified app-shell__teacher-header">
        <div className="header-content">
          <div className="title-section">
            <h2 className="page-title"><i className="bx bx-line-chart" />감정 변화 분석</h2>
            <p className="page-subtitle">학급의 감정 변화 과정을 살펴보고 도움이 필요한 학생을 확인합니다</p>
          </div>
          <div className="header-actions tea-header-actions">
            <label className="tea-period-control">
              <span>분석 기간</span>
              <select value={periodWeeks} onChange={(event) => setPeriodWeeks(event.target.value === 'all' ? 'all' : Number(event.target.value))}>
                {PERIODS.map((period) => <option key={period.value} value={period.value}>{period.label}</option>)}
              </select>
            </label>
            <button className="btn tea-refresh-button" type="button" onClick={analysisState.reload}>
              <i className="bx bx-refresh" />새로고침
            </button>
          </div>
        </div>
      </header>

      {analysisState.status === 'loading' ? <div className="tea-loading">감정 기록을 분석하고 있습니다.</div> : null}
      {analysisState.status === 'error' ? <div className="tea-error">자료를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</div> : null}

      {analysis ? (
        <>
          <section className="tea-metrics" aria-label="감정 분석 요약">
            <MetricCard label="감정 기록" value={`${analysis.metrics.records}건`} detail={`${analysis.metrics.participants}/${analysis.metrics.roster}명 참여`} />
            <MetricCard label="편안 영역" value={`${analysis.summary.comfortableRate.toFixed(1)}%`} detail="편안한 정서 선택 비율" tone="blue" />
            <MetricCard label="불편 영역" value={`${analysis.summary.uncomfortableRate.toFixed(1)}%`} detail={`직전 주 대비 ${signed(analysis.metrics.uncomfortableChange)}`} tone="rose" />
            <MetricCard label="확인할 학생" value={`${analysis.metrics.priorityCount + analysis.metrics.watchCount}명`} detail={`우선 확인 ${analysis.metrics.priorityCount}명 · 변화 관찰 ${analysis.metrics.watchCount}명`} tone="amber" />
          </section>

          <section className="tea-panel tea-trend-panel">
            <div className="tea-trend-panel-head">
              <SectionTitle note={trendMode === 'combined' ? '두 편안 영역과 두 불편 영역을 각각 합친 보조 지표입니다.' : '각 주의 전체 감정 선택을 100%로 환산했습니다.'}>주별 정서 영역 변화</SectionTitle>
              <div className="tea-chart-mode" aria-label="정서 변화 그래프 보기 방식">
                <button type="button" className={trendMode === 'quadrants' ? 'active' : ''} onClick={() => setTrendMode('quadrants')}>4영역 상세</button>
                <button type="button" className={trendMode === 'combined' ? 'active' : ''} onClick={() => setTrendMode('combined')}>편안·불편 통합</button>
              </div>
            </div>
            <EmotionLineChart key={trendMode} weekly={analysis.weekly} mode={trendMode} />
            {trendMode === 'combined' ? <p className="tea-method-note">전체 방향을 빠르게 보는 보조 그래프입니다. 에너지 수준의 차이는 4영역 상세 보기에서 함께 해석합니다.</p> : null}
          </section>

          <section className="tea-panel">
            <SectionTitle note="학생들이 기록한 감정을 편안함과 에너지 높낮이에 따라 4개 영역으로 나누었습니다.">분석 기간의 감정 분포</SectionTitle>
            <div className="tea-quadrant-summary">
              {EMOTION_QUADRANTS.map((quadrant) => (
                <div key={quadrant.id}>
                  <span><i style={{ background: quadrant.color }} />{quadrant.label}</span>
                  <strong>{analysis.summary.rates[quadrant.id].toFixed(1)}%</strong>
                  <small>{analysis.summary.counts[quadrant.id]}건</small>
                </div>
              ))}
            </div>
            <div className="tea-top-words">
              <span>이 기간에 자주 기록된 감정</span>
              {analysis.topWords.length ? analysis.topWords.map((word) => {
                const meta = quadrantMeta(word.quadrant);
                return <b key={word.name} style={{ '--word-color': meta?.color }}>{word.icon} {word.name}<em>{word.count}</em></b>;
              }) : <em>기록 없음</em>}
            </div>
          </section>

          <section className="tea-student-layout">
            <article className="tea-panel tea-student-list-panel">
              <SectionTitle note="학생 자신의 이전 기록과 비교합니다.">개인 변화 확인</SectionTitle>
              <div className="tea-profile-filters">
                {[
                  ['all', '전체'], ['priority', '우선 확인'], ['watch', '변화 관찰'], ['insufficient', '자료 확인'], ['stable', '안정'],
                ].map(([id, label]) => (
                  <span className="tea-profile-filter" key={id}>
                    <button type="button" className={statusFilter === id ? 'active' : ''} onClick={() => setStatusFilter(id)}>{label}</button>
                    {id !== 'all' ? <span className="tea-filter-tooltip" role="tooltip"><strong>{PROFILE_STATUS_GUIDE[id].label}</strong>{PROFILE_STATUS_GUIDE[id].description}</span> : null}
                  </span>
                ))}
              </div>
              <div className="tea-profile-list">
                {visibleProfiles.length ? visibleProfiles.map((profile) => (
                  <button key={profile.id} type="button" className={selectedProfile?.id === profile.id ? 'active' : ''} onClick={() => setSelectedId(profile.id)}>
                    <span><b>{profile.number}번 {profile.name}</b><small>{profile.status.reason}</small></span>
                    <ProfileStatus profile={profile} />
                  </button>
                )) : <EmptyState>해당하는 학생이 없습니다.</EmptyState>}
              </div>
            </article>
            <article className="tea-panel tea-detail-panel">
              <StudentDetail profile={selectedProfile} />
            </article>
          </section>

          <section className="tea-analysis-notes">
            <div><strong>해석 원칙</strong><p>불편 정서 자체를 위험으로 보지 않습니다. 강도, 반복, 지속 기간, 개인 기준선 변화와 교실 관찰을 함께 확인합니다.</p></div>
            <div><strong>자료 공백</strong><p>전입, 결석, 미참여로 이전 기록이 부족한 학생은 증감 순위에 넣지 않고 ‘자료 확인’으로 분리합니다.</p></div>
            <div><strong>지원 순서</strong><p>우선 확인 학생부터 비공개로 짧게 안부를 묻고, 필요하면 상담 기록과 보호자 소통으로 연결합니다.</p></div>
          </section>
        </>
      ) : null}
    </div>
  );
}
