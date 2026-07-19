// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';

vi.mock('../../src/app/AppStateContext.jsx', () => ({
  useAppState: () => ({
    currentUser: { school: 'A초', grade: '5', class: '2', name: '박선생' },
  }),
}));

import { TeacherShell } from '../../src/ui/teacher-shell/TeacherShell.jsx';

afterEach(cleanup);

const TABS = [
  { id: 'today', label: '오늘의 현황', icon: 'bx bx-home' },
  { id: 'students', label: '학생 관리', icon: 'bx bx-group' },
  { id: 'worry', label: '고민 망원경', icon: 'bx bxs-binoculars' },
  { id: 'counseling', label: '상담 관리', icon: 'bx bx-conversation' },
];

describe('TeacherShell (RTL)', () => {
  it('renders teacher header', () => {
    const { container } = render(<TeacherShell tabs={TABS} />);
    expect(container.querySelector('.teacher-header')).toBeTruthy();
    expect(container.querySelector('[data-react-shell="true"]')).toBeTruthy();
  });

  it('renders teacher label from context', () => {
    const { container } = render(<TeacherShell tabs={TABS} isAdminMode={false} />);
    const label = container.querySelector('#teacher-class');
    expect(label.textContent).toContain('박선생 선생님');
    expect(label.textContent).toContain('A초');
  });

  it('renders teacher dashboard mode label', () => {
    const { container } = render(<TeacherShell tabs={TABS} isAdminMode={false} />);
    expect(container.textContent).toContain('교사 대시보드');
  });

  it('renders admin dashboard mode label when isAdminMode=true', () => {
    const { container } = render(<TeacherShell tabs={TABS} isAdminMode={true} />);
    expect(container.textContent).toContain('관리자 대시보드');
  });

  it('renders admin scope selectors inside the header when isAdminMode=true', () => {
    const { container } = render(<TeacherShell tabs={TABS} isAdminMode={true} />);
    const scope = container.querySelector('.admin-scope-controls');
    expect(scope).toBeTruthy();
    expect(container.querySelector('.teacher-header').contains(scope)).toBe(true);
    expect(container.querySelector('#admin-school-filter')).toBeTruthy();
    expect(container.querySelector('#admin-grade-filter')).toBeTruthy();
    expect(container.querySelector('#admin-class-filter')).toBeTruthy();
    expect(container.querySelector('#apply-admin-filters')).toBeTruthy();
  });

  it('does not render admin scope selectors when isAdminMode=false', () => {
    const { container } = render(<TeacherShell tabs={TABS} isAdminMode={false} />);
    expect(container.querySelector('.admin-scope-controls')).toBeFalsy();
  });

  it('renders tab buttons for each tab', () => {
    const { container } = render(<TeacherShell tabs={TABS} />);
    const tabBtns = container.querySelectorAll('nav .tab-btn');
    expect(tabBtns.length).toBe(4);
  });

  it('initialTab is active by default', () => {
    const { container } = render(<TeacherShell tabs={TABS} currentTab="students" />);
    const activeTab = container.querySelector('nav .tab-btn.active');
    expect(activeTab).toBeTruthy();
    expect(activeTab.dataset.tab).toBe('students');
  });

  it('switching tab updates active state', () => {
    const { container } = render(<TeacherShell tabs={TABS} currentTab="today" />);
    const studentsTab = container.querySelector('[data-tab="students"]');
    fireEvent.click(studentsTab);
    expect(studentsTab.classList.contains('active')).toBe(true);
    const todayTab = container.querySelector('[data-tab="today"]');
    expect(todayTab.classList.contains('active')).toBe(false);
  });

  it('calls onTabClick when tab is clicked', () => {
    const onTabClick = vi.fn();
    const { container } = render(<TeacherShell tabs={TABS} onTabClick={onTabClick} />);
    const worryTab = container.querySelector('[data-tab="worry"]');
    fireEvent.click(worryTab);
    expect(onTabClick).toHaveBeenCalledWith('worry');
  });

  it('calls onLogout when logout button clicked', () => {
    const onLogout = vi.fn();
    const { container } = render(<TeacherShell tabs={TABS} onLogout={onLogout} />);
    const logoutBtn = container.querySelector('#teacher-logout-btn');
    fireEvent.click(logoutBtn);
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it('clicking home button resets to today tab and calls onTabClick', () => {
    const onTabClick = vi.fn();
    const { container } = render(<TeacherShell tabs={TABS} currentTab="students" onTabClick={onTabClick} />);
    const homeBtn = container.querySelector('.brand-home-btn');
    fireEvent.click(homeBtn);
    expect(onTabClick).toHaveBeenCalledWith('today');
    const todayTab = container.querySelector('[data-tab="today"]');
    expect(todayTab.classList.contains('active')).toBe(true);
  });

  it('renders empty tab-content div for legacy to fill', () => {
    const { container } = render(<TeacherShell tabs={TABS} />);
    expect(container.querySelector('#tab-content')).toBeTruthy();
  });

  it('admin tabs nav has admin-tabs class when isAdminMode=true', () => {
    const { container } = render(<TeacherShell tabs={TABS} isAdminMode={true} />);
    expect(container.querySelector('nav.admin-tabs')).toBeTruthy();
  });
});
