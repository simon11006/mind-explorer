import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EmotionHistoryView } from '../../src/ui/emotion-history/EmotionHistoryView.jsx';

describe('EmotionHistoryView', () => {
  it('renders the ready emotion-history shell with classic DOM targets', () => {
    const html = renderToStaticMarkup(React.createElement(EmotionHistoryView, {
      mode: 'ready',
      chartHasData: true,
      chartEmotions: [{ id: 'e1', emotion: '행복해', intensity: 4, date: '2026-07-20' }],
      labels: {
        flowChartTitle: 'flow',
        calendarTitle: 'calendar',
        summaryTitle: 'summary',
        aiAnalysisTitle: 'ai',
        aiLoadingText: 'loading',
      },
    }));

    expect(html).toContain('class="emotion-history-react"');
    expect(html).toContain('class="ehq-chart"');
    expect(html).toContain('class="calendar-content"');
    expect(html).toContain('class="stats-content"');
    expect(html).toContain('ai-analysis-section');
    expect(html).toContain('class="emotion-diary-host"');
  });

  it('renders chart placeholder without a canvas when recent chart data is empty', () => {
    const html = renderToStaticMarkup(React.createElement(EmotionHistoryView, {
      mode: 'ready',
      chartHasData: false,
      labels: {
        flowChartTitle: 'flow',
        chartEmptyMessage: 'empty chart',
      },
    }));

    expect(html).toContain('empty chart');
    expect(html).not.toContain('class="ehq-chart"');
  });
});
