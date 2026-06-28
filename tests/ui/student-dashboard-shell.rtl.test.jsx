// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';

vi.mock('../../src/app/AppStateContext.jsx', () => ({
  useAppState: () => ({
    currentUser: { grade: '4', class: '3', number: '7', school: 'B초', name: '이서연' },
  }),
}));

import { StudentDashboardShell } from '../../src/ui/student-shell/StudentDashboardShell.jsx';

afterEach(cleanup);

describe('StudentDashboardShell (RTL)', () => {
  it('renders student header with greeting', () => {
    const { container } = render(<StudentDashboardShell />);
    expect(container.querySelector('.app-shell__student-header')).toBeTruthy();
    const greeting = container.querySelector('#dashboard-greeting');
    expect(greeting).toBeTruthy();
    expect(greeting.textContent).toContain('이서연');
  });

  it('renders student info with grade and class', () => {
    const { container } = render(<StudentDashboardShell />);
    const info = container.querySelector('#student-info');
    expect(info).toBeTruthy();
    expect(info.textContent).toContain('4학년 3반 7번');
  });

  it('renders modules grid', () => {
    const { container } = render(<StudentDashboardShell />);
    const grid = container.querySelector('.modules-grid');
    expect(grid).toBeTruthy();
    expect(grid.dataset.reactRendered).toBe('true');
  });

  it('renders multiple module cards', () => {
    const { container } = render(<StudentDashboardShell />);
    const cards = container.querySelectorAll('.module-card');
    expect(cards.length).toBeGreaterThan(3);
  });

  it('renders 감정 학습하기 module card', () => {
    const { container } = render(<StudentDashboardShell />);
    expect(container.textContent).toContain('감정 학습하기');
  });

  it('renders dashboard footer with 내 기록 보기 button', () => {
    const { container } = render(<StudentDashboardShell />);
    expect(container.querySelector('#student-profile-btn')).toBeTruthy();
  });

  it('renders logout button', () => {
    const { container } = render(<StudentDashboardShell />);
    expect(container.querySelector('#student-dashboard-logout-btn')).toBeTruthy();
  });

  it('renders module cards with data-module attribute', () => {
    const { container } = render(<StudentDashboardShell />);
    const cards = container.querySelectorAll('[data-module]');
    expect(cards.length).toBeGreaterThan(0);
  });
});
