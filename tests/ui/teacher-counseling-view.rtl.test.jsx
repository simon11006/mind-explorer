// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherCounselingView } from '../../src/ui/teacher-counseling/TeacherCounselingView.jsx';

afterEach(cleanup);

describe('TeacherCounselingView (RTL)', () => {
  it('renders counseling management container', () => {
    const { container } = render(<TeacherCounselingView />);
    expect(container.querySelector('.counseling-main-container')).toBeTruthy();
  });

  it('renders all three stat values in header', () => {
    const { container } = render(
      <TeacherCounselingView newRequestsCount={5} todayScheduleCount={3} monthlyCount={12} />
    );
    const statNumbers = container.querySelectorAll('.stat-number');
    const texts = Array.from(statNumbers).map(el => el.textContent);
    expect(texts).toContain('5');
    expect(texts).toContain('3');
    expect(texts).toContain('12');
  });

  it('renders stat labels: 새 요청, 오늘 일정, 이번 달', () => {
    const { container } = render(<TeacherCounselingView />);
    expect(container.textContent).toContain('새 요청');
    expect(container.textContent).toContain('오늘 일정');
    expect(container.textContent).toContain('이번 달');
  });

  it('renders three counseling tab buttons', () => {
    const { container } = render(<TeacherCounselingView />);
    const tabs = container.querySelectorAll('.tab-btn');
    expect(tabs.length).toBe(3);
  });

  it('tab buttons have correct data-view labels', () => {
    const { container } = render(<TeacherCounselingView />);
    const tabs = container.querySelectorAll('.tab-btn');
    const views = Array.from(tabs).map(t => t.dataset.view);
    expect(views).toContain('requests');
    expect(views).toContain('schedule');
    expect(views).toContain('records');
  });

  it('calls onSwitchView with correct view when tab clicked', () => {
    const onSwitchView = vi.fn();
    const { container } = render(<TeacherCounselingView onSwitchView={onSwitchView} />);
    const scheduleTab = container.querySelector('[data-view="schedule"]');
    fireEvent.click(scheduleTab);
    expect(onSwitchView).toHaveBeenCalledWith('schedule');

    const recordsTab = container.querySelector('[data-view="records"]');
    fireEvent.click(recordsTab);
    expect(onSwitchView).toHaveBeenCalledWith('records');
  });

  it('shows badge on requests tab when newRequestsCount > 0', () => {
    const { container } = render(<TeacherCounselingView newRequestsCount={4} />);
    const requestsTab = container.querySelector('[data-view="requests"]');
    const badge = requestsTab.querySelector('.badge');
    expect(badge).toBeTruthy();
    expect(badge.textContent).toBe('4');
  });

  it('renders counseling-content empty div for classic JS to fill', () => {
    const { container } = render(<TeacherCounselingView />);
    expect(container.querySelector('#counseling-content')).toBeTruthy();
  });

  it('renders dash values when passed as strings (loading state from managed wrapper)', () => {
    const { container } = render(
      <TeacherCounselingView newRequestsCount="-" todayScheduleCount="-" monthlyCount="-" />
    );
    const statNumbers = container.querySelectorAll('.stat-number');
    const texts = Array.from(statNumbers).map(el => el.textContent);
    expect(texts.filter(t => t === '-').length).toBe(3);
  });

  it('renders the needsFilter placeholder instead of the main UI when needsFilter is true', () => {
    const { container } = render(<TeacherCounselingView needsFilter />);
    expect(container.querySelector('.counseling-container')).toBeTruthy();
    expect(container.querySelector('.counseling-main-container')).toBeFalsy();
    expect(container.textContent).toContain('학교, 학년, 반을 선택해주세요');
  });
});
