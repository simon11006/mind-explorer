import React, { useMemo, useState } from 'react';
import { ChartCanvas } from './ChartCanvas.jsx';
import {
  buildRiskDistConfig, buildEmotionRatioConfig, buildIntensityConfig,
  buildParticipationConfig, buildWorryConfig, buildIsolationConfig, buildNegCauseConfig,
} from './school-wide-charts.js';
import { callGrowthTrendGeminiAPI, buildSchoolStatsText, buildSchoolSummaryPrompt } from '../../data/growth-trend-ai.js';

// teacher/t-growth-trend.js Sub-Tab A(전체 분석)의 React 이전.
export function SchoolWideTab({ data, months, helpers, selectedSchool, startMonth, endMonth }) {
  const [riskDistMode, setRiskDistMode] = useState('percent');
  const [aiSummary, setAiSummary] = useState({ status: 'idle', text: '' });
  const { emotionData, studentData, sctTests, htpTests, worryData, relationshipData } = data;
  const { formatMonth, getMonthFromDate, classifyEmotion, getStudentKey } = helpers;

  const riskDistConfig = useMemo(
    () => buildRiskDistConfig(months, emotionData, classifyEmotion, getMonthFromDate, formatMonth, riskDistMode),
    [months, emotionData, riskDistMode]
  );
  const emotionRatioConfig = useMemo(
    () => buildEmotionRatioConfig(months, emotionData, classifyEmotion, getMonthFromDate, formatMonth),
    [months, emotionData]
  );
  const intensityConfig = useMemo(() => buildIntensityConfig(months, emotionData, getMonthFromDate, formatMonth), [months, emotionData]);
  const participationConfig = useMemo(
    () => buildParticipationConfig(months, { emotionData, sctTests, htpTests, studentData }, getMonthFromDate, getStudentKey, formatMonth),
    [months, emotionData, sctTests, htpTests, studentData]
  );
  const worryConfig = useMemo(() => buildWorryConfig(months, worryData, getMonthFromDate, formatMonth), [months, worryData]);
  const isolationConfig = useMemo(() => buildIsolationConfig(months, relationshipData, getStudentKey, formatMonth), [months, relationshipData]);
  const negCauseConfig = useMemo(() => buildNegCauseConfig(emotionData, classifyEmotion), [emotionData]);

  async function generateAISummary() {
    setAiSummary({ status: 'loading', text: '' });
    try {
      const statsText = buildSchoolStatsText({
        studentData, emotionData, worryData, sctTests, htpTests, relationshipData, months, formatMonth, getMonthFromDate, classifyEmotion,
      });
      const prompt = buildSchoolSummaryPrompt({ selectedSchool, startMonth, endMonth, formatMonth, statsText });
      const result = await callGrowthTrendGeminiAPI(prompt);
      setAiSummary({ status: 'done', text: result || '총평을 생성할 수 없습니다.' });
    } catch (error) {
      console.error('AI 총평 생성 오류:', error);
      setAiSummary({ status: 'error', text: '' });
    }
  }

  if (emotionData.length === 0 && studentData.length === 0) {
    return (
      <div className="growth-trend-empty">
        <div className="empty-icon">📊</div>
        <h3>분석할 데이터가 없습니다</h3>
        <p>선택한 학교와 기간에 해당하는 데이터가 없습니다.</p>
      </div>
    );
  }

  return (
    <>
      <div className="growth-trend-grid">
        <div className="growth-trend-chart-card full-width">
          <div className="chart-title-row">
            <h4 className="chart-title">📊 위험도 유형별 학생 수 변화</h4>
            <div className="risk-dist-toggle">
              <button id="gt-risk-dist-pct-btn" type="button" className={`toggle-btn ${riskDistMode === 'percent' ? 'active' : ''}`} onClick={() => setRiskDistMode('percent')}>%</button>
              <button id="gt-risk-dist-cnt-btn" type="button" className={`toggle-btn ${riskDistMode === 'count' ? 'active' : ''}`} onClick={() => setRiskDistMode('count')}>명수</button>
            </div>
          </div>
          <ChartCanvas id="gt-risk-dist-chart" config={riskDistConfig} />
        </div>

        <div className="growth-trend-chart-card">
          <h4 className="chart-title">😊 감정 긍정/부정 비율 추이</h4>
          <ChartCanvas id="gt-emotion-ratio-chart" config={emotionRatioConfig} />
        </div>

        <div className="growth-trend-chart-card">
          <h4 className="chart-title">💪 감정 강도 평균 변화</h4>
          <ChartCanvas id="gt-intensity-chart" config={intensityConfig} />
        </div>

        <div className="growth-trend-chart-card">
          <h4 className="chart-title">📝 검사 참여율 변화</h4>
          <ChartCanvas id="gt-participation-chart" config={participationConfig} />
        </div>

        <div className="growth-trend-chart-card">
          <h4 className="chart-title">🔭 고민 망원경 사용량 변화</h4>
          <ChartCanvas id="gt-worry-chart" config={worryConfig} />
        </div>

        <div className="growth-trend-chart-card">
          <h4 className="chart-title">🤝 교우관계 고립 위험 학생 수</h4>
          <ChartCanvas id="gt-isolation-chart" config={isolationConfig} />
        </div>

        <div className="growth-trend-chart-card">
          <h4 className="chart-title">📌 부정 감정 주요 원인 분포</h4>
          <ChartCanvas id="gt-neg-cause-chart" config={negCauseConfig} />
        </div>
      </div>

      <div className="growth-trend-ai-card" id="gt-ai-school-summary">
        <h4 className="ai-title">🤖 AI 학교 성장 총평</h4>
        <div className="ai-content" id="gt-ai-school-content">
          {aiSummary.status === 'idle' && (
            <button type="button" className="ai-generate-btn" onClick={generateAISummary}>
              <i className="bx bx-magic-wand" /> AI 총평 생성하기
            </button>
          )}
          {aiSummary.status === 'loading' && (
            <div className="ai-loading"><div className="spinner-small" />AI 학교 총평을 생성하고 있습니다...</div>
          )}
          {aiSummary.status === 'done' && aiSummary.text}
          {aiSummary.status === 'error' && (
            <>
              <p style={{ color: '#dc2626' }}>AI 총평 생성에 실패했습니다. 다시 시도해주세요.</p>
              <button type="button" className="ai-generate-btn" onClick={generateAISummary}>
                <i className="bx bx-refresh" /> 다시 시도
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
