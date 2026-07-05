import React, { useMemo, useState } from 'react';
import { ChartCanvas } from './ChartCanvas.jsx';
import { TestComparisonBlock } from './TestComparisonBlock.jsx';
import {
  buildGradeRiskConfig, buildGradeEmotionConfig, buildGradeDiversityConfig,
  buildGradeNegCauseConfig, buildGradeReciprocityConfig, buildGradeWorryConfig,
} from './by-grade-charts.js';
import { callGrowthTrendGeminiAPI, buildGradeStatsText, buildGradeSummaryPrompt } from '../../data/growth-trend-ai.js';

// teacher/t-growth-trend.js Sub-Tab B(학년별 분석)의 React 이전.
export function ByGradeTab({ data, months, helpers, startMonth, endMonth }) {
  const { studentData, emotionData, worryData, relationshipData, sctTests, htpTests, personalityTests } = data;
  const { formatMonth, getMonthFromDate, classifyEmotion, getStudentKey, getStudentGrade } = helpers;

  const grades = useMemo(
    () => [...new Set(studentData.map((s) => parseInt(s.grade)).filter((g) => g >= 3 && g <= 6))].sort(),
    [studentData]
  );
  const [selectedGrade, setSelectedGrade] = useState(null);
  const grade = selectedGrade && grades.includes(selectedGrade) ? selectedGrade : grades[0];
  const [aiSummary, setAiSummary] = useState({ status: 'idle', text: '' });

  const gradeEmotions = useMemo(() => emotionData.filter((e) => getStudentGrade(e) === grade), [emotionData, grade]);
  const gradeWorries = useMemo(() => worryData.filter((w) => parseInt(w.grade) === grade), [worryData, grade]);
  const gradeRelations = useMemo(() => relationshipData.filter((r) => parseInt(r.grade) === grade), [relationshipData, grade]);

  const riskConfig = useMemo(() => buildGradeRiskConfig(months, gradeEmotions, getMonthFromDate, getStudentKey, classifyEmotion, formatMonth), [months, gradeEmotions]);
  const emotionConfig = useMemo(() => buildGradeEmotionConfig(months, gradeEmotions, getMonthFromDate, classifyEmotion, formatMonth), [months, gradeEmotions]);
  const diversityConfig = useMemo(() => buildGradeDiversityConfig(months, gradeEmotions, getMonthFromDate, formatMonth), [months, gradeEmotions]);
  const negCauseConfig = useMemo(() => buildGradeNegCauseConfig(gradeEmotions, classifyEmotion), [gradeEmotions]);
  const reciprocityConfig = useMemo(() => buildGradeReciprocityConfig(months, gradeRelations, getStudentKey, formatMonth), [months, gradeRelations]);
  const worryConfig = useMemo(() => buildGradeWorryConfig(months, gradeWorries, formatMonth), [months, gradeWorries]);

  async function generateAISummary() {
    setAiSummary({ status: 'loading', text: '' });
    try {
      const statsText = buildGradeStatsText({ grade, studentData, gradeEmotions, months, formatMonth, getMonthFromDate, classifyEmotion });
      const prompt = buildGradeSummaryPrompt({ grade, startMonth, endMonth, formatMonth, statsText });
      const result = await callGrowthTrendGeminiAPI(prompt);
      setAiSummary({ status: 'done', text: result || '총평을 생성할 수 없습니다.' });
    } catch (error) {
      console.error('AI 총평 생성 오류:', error);
      setAiSummary({ status: 'error', text: '' });
    }
  }

  function selectGrade(g) {
    setSelectedGrade(g);
    setAiSummary({ status: 'idle', text: '' });
  }

  if (grades.length === 0) {
    return (
      <div className="growth-trend-empty">
        <div className="empty-icon">📊</div>
        <h3>학년 데이터가 없습니다</h3>
      </div>
    );
  }

  return (
    <>
      <div className="grade-selector-bar">
        {grades.map((g) => (
          <button key={g} type="button" className={`grade-btn ${g === grade ? 'active' : ''}`} onClick={() => selectGrade(g)}>
            {g}학년
          </button>
        ))}
      </div>

      <div className="growth-trend-grid">
        <div className="growth-trend-chart-card">
          <h4 className="chart-title">📊 위험도 점수 평균 변화</h4>
          <ChartCanvas id="gt-grade-risk-chart" config={riskConfig} />
        </div>
        <div className="growth-trend-chart-card">
          <h4 className="chart-title">😊 감정 긍정/부정 비율 추이</h4>
          <ChartCanvas id="gt-grade-emotion-chart" config={emotionConfig} />
        </div>
        <div className="growth-trend-chart-card">
          <h4 className="chart-title">🌈 감정 다양성 지수</h4>
          <ChartCanvas id="gt-grade-diversity-chart" config={diversityConfig} />
        </div>
        <div className="growth-trend-chart-card">
          <h4 className="chart-title">📌 부정 감정 원인 분포</h4>
          <ChartCanvas id="gt-grade-negcause-chart" config={negCauseConfig} />
        </div>
        <div className="growth-trend-chart-card">
          <h4 className="chart-title">🤝 교우관계 호혜성 비율</h4>
          <ChartCanvas id="gt-grade-reciprocity-chart" config={reciprocityConfig} />
        </div>
        <div className="growth-trend-chart-card">
          <h4 className="chart-title">🔭 고민 망원경 사용 빈도</h4>
          <ChartCanvas id="gt-grade-worry-chart" config={worryConfig} />
        </div>
        <div className="growth-trend-chart-card full-width">
          <h4 className="chart-title">🧪 Big Five / SCT / HTP 검사 비교</h4>
          <div id="gt-grade-test-compare">
            <TestComparisonBlock grade={grade} sctTests={sctTests} htpTests={htpTests} personalityTests={personalityTests} getMonthFromDate={getMonthFromDate} formatMonth={formatMonth} />
          </div>
        </div>
      </div>

      <div className="growth-trend-ai-card" id="gt-ai-grade-summary">
        <h4 className="ai-title">🤖 AI {grade}학년 성장 총평</h4>
        <div className="ai-content" id="gt-ai-grade-content">
          {aiSummary.status === 'idle' && (
            <button type="button" className="ai-generate-btn" onClick={generateAISummary}>
              <i className="bx bx-magic-wand" /> AI 총평 생성하기
            </button>
          )}
          {aiSummary.status === 'loading' && (
            <div className="ai-loading"><div className="spinner-small" />AI {grade}학년 총평을 생성하고 있습니다...</div>
          )}
          {aiSummary.status === 'done' && aiSummary.text}
          {aiSummary.status === 'error' && (
            <>
              <p style={{ color: '#dc2626' }}>AI 총평 생성에 실패했습니다.</p>
              <button type="button" className="ai-generate-btn" onClick={generateAISummary}>다시 시도</button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
