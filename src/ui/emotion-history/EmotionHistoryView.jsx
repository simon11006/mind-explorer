import React from 'react';

export function EmotionHistoryView({
  mode = 'loading',
  html = '',
  loadingText = '',
  labels = {},
  chartHasData = true,
}) {
  if (mode === 'ready') {
    return (
      <div className="emotion-history-react">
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
      <div className="emotion-history-react">
        <p className="loading-text"><i className="bx bx-loader bx-spin" /> {loadingText}</p>
      </div>
    );
  }

  return (
    <div
      className="emotion-history-react"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

