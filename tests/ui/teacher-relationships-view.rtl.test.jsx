// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherRelationshipsView } from '../../src/ui/teacher-relationships/TeacherRelationshipsView.jsx';

afterEach(cleanup);

describe('TeacherRelationshipsView (RTL)', () => {
  it('renders needsFilter placeholder when needsFilter=true', () => {
    const { container } = render(<TeacherRelationshipsView needsFilter={true} />);
    expect(container.textContent).toContain('학교, 학년, 반을 선택해주세요');
    expect(container.querySelector('.relationship-container')).toBeTruthy();
  });

  it('renders relationship-container in normal mode', () => {
    const { container } = render(<TeacherRelationshipsView />);
    expect(container.querySelector('.relationship-container')).toBeTruthy();
  });

  it('renders 교우관계 분석 heading', () => {
    const { container } = render(<TeacherRelationshipsView />);
    expect(container.textContent).toContain('교우관계 분석');
  });

  it('renders month selector dropdown', () => {
    const { container } = render(<TeacherRelationshipsView />);
    expect(container.querySelector('#relationship-month-select')).toBeTruthy();
  });

  it('calls onMonthChange when month select changes', () => {
    const onMonthChange = vi.fn();
    const { container } = render(<TeacherRelationshipsView onMonthChange={onMonthChange} />);
    const select = container.querySelector('#relationship-month-select');
    fireEvent.change(select, { target: { value: '2026-05' } });
    expect(onMonthChange).toHaveBeenCalledTimes(1);
  });

  it('renders AI 기반 종합 분석 section', () => {
    const { container } = render(<TeacherRelationshipsView />);
    expect(container.textContent).toContain('AI 기반 종합 분석');
  });

  it('calls onGenerateAIAnalysis when 재생성 clicked', () => {
    const onGenerateAIAnalysis = vi.fn();
    const { container } = render(<TeacherRelationshipsView onGenerateAIAnalysis={onGenerateAIAnalysis} />);
    const regenBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('재생성'));
    expect(regenBtn).toBeTruthy();
    fireEvent.click(regenBtn);
    expect(onGenerateAIAnalysis).toHaveBeenCalledTimes(1);
  });

  it('renders 주의깊게 살펴볼 영역 section', () => {
    const { container } = render(<TeacherRelationshipsView />);
    expect(container.textContent).toContain('주의깊게 살펴볼 영역');
  });
});
