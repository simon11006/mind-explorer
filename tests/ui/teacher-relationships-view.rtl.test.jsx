// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { TeacherRelationshipsView } from '../../src/ui/teacher-relationships/TeacherRelationshipsView.jsx';

afterEach(() => {
  cleanup();
  document.getElementById('student-relationship-detail-modal')?.remove();
});

describe('TeacherRelationshipsView legacy modal polish', () => {
  it('polishes the legacy student relationship detail modal when it is inserted', async () => {
    render(<TeacherRelationshipsView />);
    document.body.insertAdjacentHTML('beforeend', `
      <div id="student-relationship-detail-modal" class="modal-backdrop">
        <div class="modal-container" style="overflow-y: auto !important;">
          <div class="modal-header">
            <h3 class="modal-title">학생의 교우관계 검사 기록</h3>
            <button class="modal-close">×</button>
          </div>
          <div class="modal-content" style="padding: 0;"></div>
          <div class="modal-footer"><button>닫기</button></div>
        </div>
      </div>
    `);

    const modal = document.getElementById('student-relationship-detail-modal');
    await waitFor(() => expect(modal.classList.contains('relationship-detail-modal-polished')).toBe(true));

    const panel = modal.querySelector('.modal-container');
    const content = modal.querySelector('.modal-content');
    const closeButton = modal.querySelector('.modal-close');
    expect(panel.classList.contains('relationship-detail-modal-panel')).toBe(true);
    expect(panel.style.overflow).toBe('hidden');
    expect(content.classList.contains('relationship-detail-modal-scroll')).toBe(true);
    expect(content.style.width).toBe('100%');
    expect(content.style.maxWidth).toBe('none');
    expect(content.style.margin).toBe('0px');
    expect(content.style.overflowY).toBe('auto');
    expect(closeButton.getAttribute('aria-label')).toBe('닫기');
  });
});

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
    expect(container.querySelector('.attention-overview-section')).toBeTruthy();
    expect(container.querySelector('.attention-summary-grid')).toBeTruthy();
    expect(container.querySelectorAll('.attention-summary-card')).toHaveLength(2);
  });
});
