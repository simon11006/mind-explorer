// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherSettingsView } from '../../src/ui/teacher-settings/TeacherSettingsView.jsx';

afterEach(() => {
  cleanup();
  delete window.refreshSystemStats;
});

describe('TeacherSettingsView admin mode (RTL)', () => {
  it('renders system stats section with loading state when systemStats is null', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={true} systemStats={null} />);
    expect(container.querySelector('#system-stats')).toBeTruthy();
    expect(container.textContent).toContain('로딩중');
  });

  it('renders actual stat values when systemStats prop is provided', () => {
    const stats = { teachers: 8, students: 200, schools: 3, emotions: '1000+' };
    const { container } = render(<TeacherSettingsView isAdminMode={true} systemStats={stats} />);
    expect(container.querySelector('#total-teachers').textContent).toBe('8');
    expect(container.querySelector('#total-students').textContent).toBe('200');
    expect(container.querySelector('#total-schools').textContent).toBe('3');
    expect(container.querySelector('#total-emotions').textContent).toBe('1000+');
  });

  it('calls onRefreshStats when refresh button is clicked', () => {
    const onRefreshStats = vi.fn();
    const { container } = render(
      <TeacherSettingsView isAdminMode={true} onRefreshStats={onRefreshStats} />
    );
    const refreshBtn = Array.from(container.querySelectorAll('button'))
      .find(b => b.textContent.includes('새로고침'));
    fireEvent.click(refreshBtn);
    expect(onRefreshStats).toHaveBeenCalledTimes(1);
  });

  it('renders teacher mode without system stats section', () => {
    const { container } = render(<TeacherSettingsView isAdminMode={false} />);
    expect(container.querySelector('#total-teachers')).toBeFalsy();
    expect(container.textContent).toContain('개인 설정');
  });
});
