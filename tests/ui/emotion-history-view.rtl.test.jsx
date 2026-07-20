// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { EmotionHistoryView } from '../../src/ui/emotion-history/EmotionHistoryView.jsx';

afterEach(cleanup);

const LABELS = {
  flowChartTitle: '최근 한 달 감정 분포',
  calendarTitle: '감정 달력',
  summaryTitle: '이번 달 감정 요약',
  aiAnalysisTitle: 'AI 감정 분석',
  aiLoadingText: 'AI가 분석 중...',
  chartEmptyMessage: '지난 달 감정 기록이 없어요.',
};

describe('EmotionHistoryView (RTL)', () => {
  it('renders loading text in loading mode', () => {
    const { container } = render(
      <EmotionHistoryView mode="loading" loadingText="감정 기록을 불러오는 중..." />
    );
    expect(container.textContent).toContain('감정 기록을 불러오는 중...');
    expect(container.querySelector('.emotion-history-react')).toBeTruthy();
  });

  it('defaults to loading mode when no mode prop given', () => {
    const { container } = render(<EmotionHistoryView />);
    expect(container.querySelector('.emotion-history-react')).toBeTruthy();
  });

  it('renders 4 section containers in ready mode', () => {
    const { container } = render(
      <EmotionHistoryView mode="ready" labels={LABELS} />
    );
    const sections = container.querySelectorAll('.emotion-section-container');
    expect(sections.length).toBe(4);
  });

  it('renders section titles from labels in ready mode', () => {
    const { container } = render(
      <EmotionHistoryView mode="ready" labels={LABELS} />
    );
    expect(container.textContent).toContain('최근 한 달 감정 분포');
    expect(container.textContent).toContain('감정 달력');
    expect(container.textContent).toContain('이번 달 감정 요약');
    expect(container.textContent).toContain('AI 감정 분석');
  });

  it('renders the four-quadrant emotion distribution when chartHasData=true', () => {
    const { container } = render(
      <EmotionHistoryView
        mode="ready"
        labels={LABELS}
        chartHasData={true}
        chartEmotions={[{ id: 'e1', emotion: '행복해', intensity: 4, date: '2026-07-20' }]}
      />
    );
    expect(container.querySelector('.ehq-chart')).toBeTruthy();
    expect(container.textContent).toContain('편안 · 에너지↑');
    expect(container.textContent).toContain('1건');
  });

  it('renders chart placeholder when chartHasData=false in ready mode', () => {
    const { container } = render(
      <EmotionHistoryView mode="ready" labels={LABELS} chartHasData={false} />
    );
    expect(container.querySelector('.ehq-chart')).toBeFalsy();
    expect(container.querySelector('.placeholder-message')).toBeTruthy();
    expect(container.textContent).toContain('지난 달 감정 기록이 없어요.');
  });

  it('renders html passthrough when mode is neither loading nor ready', () => {
    const { container } = render(
      <EmotionHistoryView mode="empty" html="<p id='custom'>커스텀 콘텐츠</p>" />
    );
    expect(container.querySelector('#custom')).toBeTruthy();
    expect(container.textContent).toContain('커스텀 콘텐츠');
  });

  it('renders emotion-diary-host div in ready mode', () => {
    const { container } = render(
      <EmotionHistoryView mode="ready" labels={LABELS} />
    );
    expect(container.querySelector('.emotion-diary-host')).toBeTruthy();
  });
});
