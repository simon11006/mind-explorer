// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { TeacherWorryBoardView } from '../../src/ui/teacher-worry-board/TeacherWorryBoardView.jsx';

afterEach(cleanup);

describe('TeacherWorryBoardView (RTL)', () => {
  it('renders worry board container', () => {
    const { container } = render(<TeacherWorryBoardView />);
    expect(container.querySelector('.worry-board-teacher-container')).toBeTruthy();
  });

  it('renders header with 고민 망원경 title', () => {
    const { container } = render(<TeacherWorryBoardView />);
    expect(container.textContent).toContain('고민 망원경');
  });

  it('renders 4 stat cards', () => {
    const { container } = render(<TeacherWorryBoardView />);
    const cards = container.querySelectorAll('.stat-card');
    expect(cards.length).toBe(4);
  });

  it('renders stat card labels: 전체 고민글, 답변 대기, 해결 완료, 총 댓글수', () => {
    const { container } = render(<TeacherWorryBoardView />);
    expect(container.textContent).toContain('전체 고민글');
    expect(container.textContent).toContain('답변 대기');
    expect(container.textContent).toContain('해결 완료');
    expect(container.textContent).toContain('총 댓글수');
  });

  it('renders teacher mode description (not admin)', () => {
    const { container } = render(<TeacherWorryBoardView isAdminMode={false} />);
    expect(container.textContent).toContain('학생들의 고민을 확인하고 답변할 수 있습니다');
  });

  it('renders admin mode description when isAdminMode=true', () => {
    const { container } = render(<TeacherWorryBoardView isAdminMode={true} />);
    expect(container.textContent).toContain('전체 학교의 고민을 통합 관리할 수 있습니다');
  });

  it('renders needsFilter placeholder when needsFilter=true', () => {
    const { container } = render(<TeacherWorryBoardView needsFilter={true} />);
    expect(container.textContent).toContain('학교, 학년, 반을 선택해주세요');
    expect(container.querySelector('.stat-card')).toBeFalsy();
  });

  it('renders teacher-worry-board content div', () => {
    const { container } = render(<TeacherWorryBoardView />);
    expect(container.querySelector('#teacher-worry-board')).toBeTruthy();
  });

  it('shows 교사용 in title for teacher mode', () => {
    const { container } = render(<TeacherWorryBoardView isAdminMode={false} />);
    expect(container.textContent).toContain('교사용');
  });

  it('shows 관리자용 in title for admin mode', () => {
    const { container } = render(<TeacherWorryBoardView isAdminMode={true} />);
    expect(container.textContent).toContain('관리자용');
  });
});
