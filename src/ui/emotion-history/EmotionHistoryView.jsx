import React, { useRef, useEffect } from 'react';
import { useEmotionHistoryData } from './useEmotionHistoryData.js';

export function EmotionHistoryView({
  mode = 'loading',
  html = '',
  loadingText = '',
  labels = {},
  chartHasData = true,
  containerRef,
}) {
  if (mode === 'ready') {
    return (
      <div className="emotion-history-react" ref={containerRef}>
        <div className="emotion-section-container chart-section">
          <h4 className="emotion-section-title flow">{labels.flowChartTitle}</h4>
          <div className="chart-inner-wrapper" style={{ height: '300px', marginBottom: '20px' }}>
            {chartHasData ? (
              <canvas id="emotion-chart" />
            ) : (
              <div className="placeholder-message">
                <p>{labels.chartEmptyMessage}</p>
              </div>
            )}
          </div>
        </div>

        <div className="emotion-section-container calendar-section">
          <h4 className="emotion-section-title calendar">{labels.calendarTitle}</h4>
          <div className="calendar-content" style={{ width: '100%' }} />
        </div>

        <div className="emotion-section-container stats-section">
          <h4 className="emotion-section-title summary">{labels.summaryTitle}</h4>
          <div className="stats-content" />
        </div>

        <div className="emotion-section-container ai-analysis-section">
          <h4 className="emotion-section-title ai-analysis">{labels.aiAnalysisTitle}</h4>
          <div className="loading-insights">
            <p><i className="bx bx-loader bx-spin" /> {labels.aiLoadingText}</p>
          </div>
        </div>

        <div className="emotion-diary-host" />
      </div>
    );
  }

  if (mode === 'loading') {
    return (
      <div className="emotion-history-react" ref={containerRef}>
        <p className="loading-text"><i className="bx bx-loader bx-spin" /> {loadingText}</p>
      </div>
    );
  }

  return (
    <div
      className="emotion-history-react"
      ref={containerRef}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function EmotionHistoryEmptyState() {
  const t = typeof window !== 'undefined' && window.t;
  return (
    <div className="emotion-history-react">
      <div className="empty-emotions-main-container">
        <div className="empty-emotions-card">
          <div className="empty-emotions-icon">
            <div className="icon-circle">
              <i className="bx bx-heart" style={{ fontSize: '2rem', color: 'white' }} />
            </div>
          </div>
          <div className="empty-emotions-content">
            <h3>{t ? t('profile.emotionHistory.noRecords.title') : 'No emotion records yet'}</h3>
            <p className="empty-emotions-subtitle">{t ? t('profile.emotionHistory.noRecords.subtitle') : 'There are no saved emotion records yet.'}</p>
            <p className="empty-emotions-description">
              {t ? (t('profile.emotionHistory.noRecords.todayQuestion') || 'How are you feeling today?') : 'How are you feeling today?'}<br />
              {t ? (t('profile.emotionHistory.noRecords.recordAdvice') || 'Record your first emotion.') : 'Record your first emotion.'}
            </p>
            <div className="empty-emotions-features">
              <div className="feature-item"><span className="feature-icon">Stats</span><span>{t ? t('profile.emotionHistory.statsTitle') : 'Emotion stats'}</span></div>
              <div className="feature-item"><span className="feature-icon">Cal</span><span>{t ? t('profile.emotionHistory.features.calendar') : 'Emotion calendar'}</span></div>
              <div className="feature-item"><span className="feature-icon">AI</span><span>{t ? t('profile.emotionHistory.features.aiAnalysis') : 'AI analysis'}</span></div>
            </div>
            <button
              className="btn empty-emotions-btn"
              onClick={() => window.openModule && window.openModule('emotion')}
            >
              <i className="bx bx-plus" /> {t ? t('profile.emotionHistory.noRecords.button') : 'Record first emotion'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EmotionHistoryViewManaged({ userInfo }) {
  const { loading, data } = useEmotionHistoryData(userInfo);
  const containerRef = useRef(null);

  useEffect(() => {
    if (loading || !data || !containerRef.current) return;
    const { allEmotions, currentMonthEmotions, recentMonthEmotions } = data;
    if (allEmotions.length === 0) return;

    const container = containerRef.current;

    if (recentMonthEmotions.length > 0 && window.renderEmotionChart) {
      window.renderEmotionChart(recentMonthEmotions);
    }

    const calendarContent = container.querySelector('.calendar-content');
    if (calendarContent && window.renderEmotionCalendarWithStickers) {
      try {
        window.renderEmotionCalendarWithStickers(allEmotions, calendarContent);
      } catch (e) {
        console.error('Calendar render error:', e);
        calendarContent.innerHTML = '<p class="error-message">Could not load the calendar.</p>';
      }
    }

    const statsContent = container.querySelector('.stats-content');
    if (statsContent && window.renderEmotionStats) {
      window.renderEmotionStats(
        currentMonthEmotions.length > 0 ? currentMonthEmotions : recentMonthEmotions,
        statsContent
      );
    }

    const aiSection = container.querySelector('.ai-analysis-section');
    const diaryHost = container.querySelector('.emotion-diary-host') || container;
    const t = window.t;
    const aiTitle = t ? t('profile.emotionHistory.aiAnalysisTitle') : 'AI 감정 분석';

    if (window.generateEmotionInsights) {
      window.generateEmotionInsights(recentMonthEmotions)
        .then(html => {
          if (aiSection) aiSection.innerHTML = `<h4 class="emotion-section-title ai-analysis">${aiTitle}</h4><div class="insights-content">${html}</div>`;
        })
        .catch(err => {
          if (aiSection) aiSection.innerHTML = `<h4 class="emotion-section-title ai-analysis">${aiTitle}</h4><div class="insight-error"><p>감정 분석 중 오류가 발생했습니다.</p><p>오류 세부 정보: ${err.message}</p></div>`;
        })
        .finally(() => {
          if (window.addEmotionDiary) window.addEmotionDiary(recentMonthEmotions, diaryHost);
          window.isLoadingEmotionHistory = false;
        });
    } else {
      if (window.addEmotionDiary) window.addEmotionDiary(recentMonthEmotions, diaryHost);
      window.isLoadingEmotionHistory = false;
    }
  }, [loading, data]);

  if (loading) {
    const loadingText = window.t ? window.t('profile.emotionHistory.loadingText') : '감정 기록을 불러오는 중...';
    return <EmotionHistoryView mode="loading" loadingText={loadingText} />;
  }

  if (!data || data.allEmotions.length === 0) {
    return <EmotionHistoryEmptyState />;
  }

  const t = window.t;
  const labels = {
    flowChartTitle: t ? t('profile.emotionHistory.flowChart.title') : 'Emotion flow',
    calendarTitle: t ? t('profile.emotionHistory.calendar.title') : 'Emotion calendar',
    summaryTitle: t ? t('profile.emotionHistory.summary.title') : 'Emotion summary',
    aiAnalysisTitle: t ? t('profile.emotionHistory.aiAnalysisTitle') : 'AI emotion analysis',
    aiLoadingText: t ? t('profile.emotionHistory.aiAnalysisLoading') : 'AI is analyzing emotions...',
    chartEmptyMessage: t ? t('profile.emotionHistory.flowChart.emptyMessage') : 'No emotion records in the last month.',
  };

  return (
    <EmotionHistoryView
      mode="ready"
      chartHasData={data.recentMonthEmotions.length > 0}
      labels={labels}
      containerRef={containerRef}
    />
  );
}
