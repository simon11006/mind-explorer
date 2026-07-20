import React, { useState } from 'react';
import { GrowthTrend, TAB_LABELS } from './GrowthTrend.jsx';
import { useGrowthTrendData } from './useGrowthTrendData.js';
import { SchoolWideTab } from './SchoolWideTab.jsx';
import { ByGradeTab } from './ByGradeTab.jsx';
import { ResearchStatsTab } from './ResearchStatsTab.jsx';
import { SemesterCompareTab } from './SemesterCompareTab.jsx';
import { MeasurementView } from '../measurement/MeasurementView.jsx';
import { exportGrowthTrendPDF, exportGrowthTrendExcel } from './export.js';

function pickInitialTab(isAdminMode, measureEnabled) {
  const visible = Object.entries(TAB_LABELS)
    .filter(([id, tab]) => (id !== 'measurement' || measureEnabled) && (isAdminMode || tab.teacherVisible));
  return visible[0]?.[0] || 'research-stats';
}

// t-growth-trend.js Phase P 완료 — 이 컴포넌트가 useGrowthTrendData로 데이터/스코프/서브탭
// 상태를 전부 소유하고, 서브탭 5개 각각을 실제 React 컴포넌트로 렌더한다.
export function GrowthTrendManaged({ isAdminMode = false, teacherInfo = {}, adminFilters = {} }) {
  const measureEnabled = true;
  const [activeTab, setActiveTab] = useState(() => pickInitialTab(isAdminMode, measureEnabled));
  const growthData = useGrowthTrendData({ isAdminMode, teacherInfo, adminFilters });

  // 교사 모드인데 계정에 학교 정보가 없으면 안내(원본 renderGrowthTrendTab()의 조기 반환과 동일).
  if (!isAdminMode && !teacherInfo?.school) {
    return (
      <div className="growth-trend-container">
        <div className="growth-trend-empty">
          <div className="empty-icon">🏫</div>
          <h3>학교 정보가 필요합니다</h3>
          <p>성장 추이 분석을 보려면 교사 계정에 학교 정보가 있어야 합니다.</p>
        </div>
      </div>
    );
  }

  const state = {
    currentSubTab: activeTab,
    selectedSchool: growthData.scope.selectedSchool,
    startMonth: growthData.scope.startMonth,
    endMonth: growthData.scope.endMonth,
  };

  async function handleInitialLoad({ selectedSchool, startMonth, endMonth }) {
    // useGrowthTrendData가 마운트 시 자체적으로 초기 로드를 수행하므로, 사용자가 스코프를
    // 직접 바꾼 경우에만 반영한다(최초 로드 시 selectedSchool 등은 아직 빈 값).
    if (selectedSchool && startMonth && endMonth
      && (selectedSchool !== growthData.scope.selectedSchool || startMonth !== growthData.scope.startMonth || endMonth !== growthData.scope.endMonth)) {
      await growthData.applyScope({ selectedSchool, startMonth, endMonth });
    }
  }

  async function handleApplyScope({ selectedSchool, startMonth, endMonth }) {
    await growthData.applyScope({ selectedSchool, startMonth, endMonth });
  }

  async function handleApplyResearchPeriod(nextPeriod) {
    const nextScope = {
      selectedSchool: growthData.scope.selectedSchool,
      startMonth: [nextPeriod.researchPreStart, nextPeriod.researchPostStart].sort()[0],
      endMonth: [nextPeriod.researchPreEnd, nextPeriod.researchPostEnd].sort().at(-1),
    };
    growthData.applyResearchPeriod(nextPeriod);
    await growthData.applyScope(nextScope);
  }

  async function handleSwitchSubTab(tabName) {
    setActiveTab(tabName);
  }

  function handleExportPDF() {
    exportGrowthTrendPDF('.growth-trend-container', {
      selectedSchool: growthData.scope.selectedSchool,
      startMonth: growthData.scope.startMonth,
      endMonth: growthData.scope.endMonth,
      scope: activeTab === 'by-grade' ? 'grade' : 'school',
    }).catch((error) => {
      console.error('PDF 생성 오류:', error);
      alert('PDF 생성에 실패했습니다. 다시 시도해주세요.');
    });
  }

  function handleExportExcel() {
    exportGrowthTrendExcel({
      selectedSchool: growthData.scope.selectedSchool,
      startMonth: growthData.scope.startMonth,
      endMonth: growthData.scope.endMonth,
      months: growthData.months,
      emotionData: growthData.emotionData,
      worryData: growthData.worryData,
      studentData: growthData.studentData,
      formatMonth: growthData.helpers.formatMonth,
      getMonthFromDate: growthData.helpers.getMonthFromDate,
      classifyEmotion: growthData.helpers.classifyEmotion,
      getStudentGrade: growthData.helpers.getStudentGrade,
    });
  }

  const tabData = {
    studentData: growthData.studentData,
    emotionData: growthData.emotionData,
    sctTests: growthData.sctTests,
    htpTests: growthData.htpTests,
    worryData: growthData.worryData,
    personalityTests: growthData.personalityTests,
    relationshipData: growthData.relationshipData,
  };

  let subContent = null;
  if (activeTab === 'school-wide') {
    subContent = (
      <SchoolWideTab
        data={tabData} months={growthData.months} helpers={growthData.helpers}
        selectedSchool={growthData.scope.selectedSchool} startMonth={growthData.scope.startMonth} endMonth={growthData.scope.endMonth}
      />
    );
  } else if (activeTab === 'by-grade') {
    subContent = (
      <ByGradeTab
        data={tabData} months={growthData.months} helpers={growthData.helpers}
        startMonth={growthData.scope.startMonth} endMonth={growthData.scope.endMonth}
      />
    );
  } else if (activeTab === 'research-stats') {
    subContent = (
      <ResearchStatsTab
        data={tabData} months={growthData.months} helpers={growthData.helpers}
        isAdminMode={isAdminMode} teacherInfo={teacherInfo}
        selectedSchool={growthData.scope.selectedSchool} startMonth={growthData.scope.startMonth} endMonth={growthData.scope.endMonth}
        researchPeriod={growthData.researchPeriod} onApplyResearchPeriod={handleApplyResearchPeriod}
        researchPeriods={growthData.researchPeriods}
      />
    );
  } else if (activeTab === 'semester-compare') {
    subContent = (
      <SemesterCompareTab
        startMonth={growthData.scope.startMonth} endMonth={growthData.scope.endMonth}
        emotionData={growthData.emotionData} sctTests={growthData.sctTests}
        htpTests={growthData.htpTests} personalityTests={growthData.personalityTests}
      />
    );
  } else if (activeTab === 'measurement') {
    subContent = <MeasurementView emotions={growthData.emotionData || []} />;
  }

  return (
    <GrowthTrend
      state={state}
      schools={growthData.schools}
      isAdminMode={isAdminMode}
      teacherInfo={teacherInfo}
      measureEnabled={measureEnabled}
      onInitialLoad={handleInitialLoad}
      onApplyScope={handleApplyScope}
      onSwitchSubTab={handleSwitchSubTab}
      onExportPDF={handleExportPDF}
      onExportExcel={handleExportExcel}
    >
      {subContent}
    </GrowthTrend>
  );
}
