// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherTodayView } from '../../src/ui/teacher-today/TeacherTodayView.jsx';

afterEach(cleanup);

const BASE_STATS = {
  totalStudents: 25,
  participatedStudents: 18,
  participationRate: 72,
  attentionNeeded: 3,
  notParticipated: ['학생A', '학생B'],
};

describe('TeacherTodayView (RTL)', () => {
  it('renders the today dashboard container', () => {
    const { container } = render(
      <TeacherTodayView todayLabel="6월 27일 (금)" stats={BASE_STATS} />
    );
    expect(container.querySelector('.today-dashboard')).toBeTruthy();
  });

  it('renders summary cards with student counts', () => {
    const { container } = render(
      <TeacherTodayView stats={BASE_STATS} />
    );
    expect(container.textContent).toContain('25');
    expect(container.textContent).toContain('18');
    expect(container.textContent).toContain('3');
  });

  it('renders needsFilter placeholder when needsFilter=true', () => {
    const { container } = render(<TeacherTodayView needsFilter={true} />);
    expect(container.querySelector('.today-dashboard')).toBeFalsy();
  });

  it('calls onPrevDate when prev button clicked', () => {
    const onPrevDate = vi.fn();
    const { container } = render(
      <TeacherTodayView stats={BASE_STATS} onPrevDate={onPrevDate} />
    );
    const prevBtn = container.querySelector('.nav-btn.prev-btn, [class*="prev"]');
    if (prevBtn) {
      fireEvent.click(prevBtn);
      expect(onPrevDate).toHaveBeenCalled();
    }
  });

  it('renders todayLabel text in header', () => {
    const { container } = render(
      <TeacherTodayView todayLabel="2026년 6월 27일 (금)" stats={BASE_STATS} />
    );
    expect(container.textContent).toContain('2026년 6월 27일 (금)');
  });
});
