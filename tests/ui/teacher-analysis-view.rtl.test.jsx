// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherAnalysisView } from '../../src/ui/teacher-analysis/TeacherAnalysisView.jsx';

afterEach(cleanup);

describe('TeacherAnalysisView (RTL)', () => {
  it('renders needsFilter placeholder when needsFilter=true', () => {
    const { container } = render(<TeacherAnalysisView needsFilter={true} />);
    expect(container.textContent).toContain('학교, 학년, 반을 선택해주세요');
    expect(container.querySelector('.analysis-container')).toBeTruthy();
  });

  it('renders analysis container in normal mode', () => {
    const { container } = render(<TeacherAnalysisView />);
    expect(container.querySelector('.analysis-container')).toBeTruthy();
  });

  it('renders 감정 분석 heading', () => {
    const { container } = render(<TeacherAnalysisView />);
    expect(container.textContent).toContain('감정 분석');
  });

  it('renders 5 pattern tab buttons', () => {
    const { container } = render(<TeacherAnalysisView />);
    const profileTabs = container.querySelectorAll('.profile-tab-btn');
    expect(profileTabs.length).toBe(5);
  });

  it('calls onShowPatternTab when pattern tab clicked', () => {
    const onShowPatternTab = vi.fn();
    const { container } = render(<TeacherAnalysisView onShowPatternTab={onShowPatternTab} />);
    const tabs = container.querySelectorAll('.profile-tab-btn');
    fireEvent.click(tabs[1]);
    expect(onShowPatternTab).toHaveBeenCalledWith('attention');
  });

  it('calls onPrevMonth when prev month button clicked', () => {
    const onPrevMonth = vi.fn();
    const { container } = render(<TeacherAnalysisView onPrevMonth={onPrevMonth} />);
    const prevBtn = container.querySelector('#prev-emotion-month');
    fireEvent.click(prevBtn);
    expect(onPrevMonth).toHaveBeenCalledTimes(1);
  });

  it('calls onNextMonth when next month button clicked', () => {
    const onNextMonth = vi.fn();
    const { container } = render(<TeacherAnalysisView onNextMonth={onNextMonth} />);
    const nextBtn = container.querySelector('#next-emotion-month');
    fireEvent.click(nextBtn);
    expect(onNextMonth).toHaveBeenCalledTimes(1);
  });

  it('calls onDownloadScreenshot when download button clicked', () => {
    const onDownloadScreenshot = vi.fn();
    const { container } = render(<TeacherAnalysisView onDownloadScreenshot={onDownloadScreenshot} />);
    const downloadBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('결과 다운로드'));
    fireEvent.click(downloadBtn);
    expect(onDownloadScreenshot).toHaveBeenCalledTimes(1);
  });

  it('calls onRegenerateAI when 새로고침 button clicked', () => {
    const onRegenerateAI = vi.fn();
    const { container } = render(<TeacherAnalysisView onRegenerateAI={onRegenerateAI} />);
    const refreshBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('새로고침'));
    expect(refreshBtn).toBeTruthy();
    fireEvent.click(refreshBtn);
    expect(onRegenerateAI).toHaveBeenCalledTimes(1);
  });
});
