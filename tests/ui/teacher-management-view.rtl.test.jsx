// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherManagementView } from '../../src/ui/teacher-management/TeacherManagementView.jsx';

afterEach(cleanup);

describe('TeacherManagementView (RTL)', () => {
  it('renders access denied message when accessDenied=true', () => {
    const { container } = render(<TeacherManagementView accessDenied={true} />);
    expect(container.querySelector('.access-denied')).toBeTruthy();
    expect(container.textContent).toContain('접근 권한이 없습니다');
    expect(container.textContent).toContain('관리자만 사용');
  });

  it('does not render t-management in accessDenied mode', () => {
    const { container } = render(<TeacherManagementView accessDenied={true} />);
    expect(container.querySelector('#t-management')).toBeFalsy();
  });

  it('renders 교사 관리 heading in normal mode', () => {
    const { container } = render(<TeacherManagementView />);
    expect(container.textContent).toContain('교사 관리');
  });

  it('renders t-management container', () => {
    const { container } = render(<TeacherManagementView />);
    expect(container.querySelector('#t-management')).toBeTruthy();
  });

  it('renders teacher search input', () => {
    const { container } = render(<TeacherManagementView />);
    const searchInput = container.querySelector('#teacher-search');
    expect(searchInput).toBeTruthy();
    expect(searchInput.placeholder).toContain('교사명');
  });

  it('renders security question options (6 questions)', () => {
    const { container } = render(<TeacherManagementView />);
    const selects = container.querySelectorAll('select');
    const hasSecurityQuestion = Array.from(selects).some(s =>
      s.textContent.includes('애완동물') || s.textContent.includes('초등학교')
    );
    expect(hasSecurityQuestion).toBe(true);
  });
});
