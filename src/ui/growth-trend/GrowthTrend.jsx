import React, { useEffect, useMemo, useState } from 'react';

// research-stats를 맨 앞에 둔다 — 교사는 이 탭만 보고(단일 탭이라 바로 표시), 관리자도
// 학교 전체용 다른 탭들(school-wide/by-grade)보다 먼저 이 탭이 기본 선택되어야 교사 화면과
// 첫 화면이 일치한다(관리자가 "관리자 화면이 교사와 다르다"고 느끼던 원인 — 기본 탭이
// school-wide였음). 객체 삽입 순서가 곧 탭 노출 순서·기본 선택 순서다(Object.entries 사용).
const TAB_LABELS = {
  'research-stats': { icon: 'bx bx-bar-chart-alt-2', label: '사전·사후 분석', teacherVisible: true },
  'school-wide': { icon: 'bx bx-building', label: '전체 분석', adminOnly: true },
  'by-grade': { icon: 'bx bx-layer', label: '학년별 분석', adminOnly: true },
  'semester-compare': { icon: 'bx bx-transfer-alt', label: '학기 비교' },
  measurement: { icon: 'bx bx-pulse', label: '마음 지표(새 모델)' },
};

function monthParts(value) {
  const [year, month] = String(value || '').split('-').map(Number);
  const now = new Date();
  return {
    year: year || now.getFullYear(),
    month: month || now.getMonth() + 1,
  };
}

function monthValue(parts) {
  return `${parts.year}-${String(parts.month).padStart(2, '0')}`;
}

function MonthSelector({ idPrefix, value, onChange }) {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let year = currentYear - 5; year <= currentYear + 1; year += 1) years.push(year);
  const months = Array.from({ length: 12 }, (_, index) => index + 1);
  const selected = monthParts(value);

  function update(next) {
    onChange(monthValue({ ...selected, ...next }));
  }

  return (
    <div className="gt-month-selector">
      <select
        id={`${idPrefix}-year`}
        className="gt-year-select"
        value={selected.year}
        onChange={(event) => update({ year: Number(event.target.value) })}
      >
        {years.map((year) => <option value={year} key={year}>{year}년</option>)}
      </select>
      <select
        id={`${idPrefix}-month-sel`}
        className="gt-month-select"
        value={selected.month}
        onChange={(event) => update({ month: Number(event.target.value) })}
      >
        {months.map((month) => <option value={month} key={month}>{month}월</option>)}
      </select>
    </div>
  );
}

function LoadingBlock() {
  return (
    <div className="growth-trend-loading">
      <div className="gt-spinner" />
      <p>데이터를 불러오는 중...</p>
    </div>
  );
}

export function GrowthTrend({
  state,
  schools = [],
  isAdminMode = false,
  teacherInfo = {},
  measureEnabled = true,
  onInitialLoad,
  onApplyScope,
  onSwitchSubTab,
  onExportPDF,
  onExportExcel,
  children,
}) {
  const visibleTabs = useMemo(() => Object.entries(TAB_LABELS)
    .filter(([id, tab]) => (id !== 'measurement' || measureEnabled) && (isAdminMode || tab.teacherVisible)), [isAdminMode, measureEnabled]);

  const initialTab = visibleTabs.some(([id]) => id === state.currentSubTab)
    ? state.currentSubTab
    : visibleTabs[0]?.[0] || 'research-stats';
  const [selectedSchool, setSelectedSchool] = useState(state.selectedSchool || schools[0] || '');
  const [startMonth, setStartMonth] = useState(state.startMonth || '');
  const [endMonth, setEndMonth] = useState(state.endMonth || '');
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);

  // 헤더의 관리자 학교 필터(admin-scope-controls, applyAdminFilters)가 이 화면의 학교
  // 스코프도 함께 이끌게 한다 — 예전엔 이 탭 안에 별도 학교 선택이 있어 헤더와 중복이었다
  // ("헤더에도 학교 선택이 있는데 아래에 또 있다" 피드백). classic이 window에 던지는
  // adminFiltersChanged CustomEvent를 그대로 구독한다(다른 관리자 화면들과 동일한 소스).
  useEffect(() => {
    if (!isAdminMode) return undefined;
    function onAdminFiltersChanged(event) {
      const nextSchool = event.detail?.school;
      if (!nextSchool || nextSchool === selectedSchool) return;
      setSelectedSchool(nextSchool);
      onApplyScope?.({ selectedSchool: nextSchool, startMonth, endMonth, currentSubTab: activeTab });
    }
    window.addEventListener('adminFiltersChanged', onAdminFiltersChanged);
    return () => window.removeEventListener('adminFiltersChanged', onAdminFiltersChanged);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminMode, selectedSchool, startMonth, endMonth, activeTab]);

  const classLabel = teacherInfo.grade && teacherInfo.class
    ? `${teacherInfo.grade}학년 ${teacherInfo.class}반`
    : teacherInfo.school || '';

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      await onInitialLoad?.({ selectedSchool, startMonth, endMonth, currentSubTab: activeTab });
      if (alive) setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  async function applyScope() {
    setLoading(true);
    await onApplyScope?.({ selectedSchool, startMonth, endMonth, currentSubTab: activeTab });
    setLoading(false);
  }

  async function switchTab(tabName) {
    setActiveTab(tabName);
    setLoading(true);
    await onSwitchSubTab?.(tabName);
    setLoading(false);
  }

  return (
    <div className="growth-trend-container">
      <div className="growth-trend-header">
        <div className="header-top">
          <div>
            <h2 className="page-title"><i className="bx bx-trending-up" />성장 추이 분석</h2>
            <div className="page-subtitle">학급 구성 변화를 포함한 두 시점의 집단 차이를 분석하고, 지속 재학생의 개인 내 변화를 보조적으로 확인합니다.</div>
          </div>
          <div className="growth-trend-report-actions">
            <button className="report-btn" type="button" onClick={onExportPDF}>
              <i className="bx bxs-file-pdf" /> PDF
            </button>
            <button className="report-btn" type="button" onClick={onExportExcel}>
              <i className="bx bxs-file-export" /> Excel
            </button>
          </div>
        </div>
      </div>

      {isAdminMode && activeTab !== 'research-stats' ? (
        // 학교 선택은 헤더의 admin-scope-controls(위 useEffect)가 이끌므로 여기서는 기간만 다룬다.
        // research-stats 탭은 자체 사전·사후 측정 월 지정 + 분석 실행 버튼이 이미 기간을 적용하므로
        // ("헤더 아래에 학교/기간 선택이 또 있다" 피드백) 이 탭에서는 통째로 숨긴다.
        <div className="growth-trend-scope">
          <span className="scope-label">📅 기간</span>
          <MonthSelector idPrefix="gt-start" value={startMonth} onChange={setStartMonth} />
          <span className="scope-separator">~</span>
          <MonthSelector idPrefix="gt-end" value={endMonth} onChange={setEndMonth} />
          <button className="scope-apply-btn" type="button" onClick={applyScope}>적용</button>
        </div>
      ) : !isAdminMode ? (
        <div className="growth-trend-class-context">
          <i className="bx bx-group" />
          <span>분석 대상</span>
          <strong>{classLabel}</strong>
        </div>
      ) : null}

      {visibleTabs.length > 1 ? <div className="growth-trend-sub-tabs">
        {visibleTabs.map(([id, tab]) => (
          <button
            className={`sub-tab-btn ${activeTab === id ? 'active' : ''}`}
            type="button"
            onClick={() => switchTab(id)}
            key={id}
          >
            <i className={tab.icon} /> {tab.label}
          </button>
        ))}
      </div> : null}

      {loading && <LoadingBlock />}
      <div id="gt-sub-content" style={{ display: loading ? 'none' : undefined }}>
        {!loading && children}
      </div>
    </div>
  );
}

export { TAB_LABELS };
