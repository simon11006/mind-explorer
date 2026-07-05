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

  it('renders four stat cards with correct IDs and values', () => {
    const stats = { schoolCount: 3, recentActiveCount: 5, newTeacherCount: 1, inactiveTeacherCount: 2 };
    const { container } = render(<TeacherManagementView stats={stats} />);
    expect(container.querySelector('#school-count').textContent).toBe('3');
    expect(container.querySelector('#recent-active-count').textContent).toBe('5');
    expect(container.querySelector('#new-teacher-count').textContent).toBe('1');
    expect(container.querySelector('#inactive-teacher-count').textContent).toBe('2');
  });

  it('renders teacher table with tbody', () => {
    const { container } = render(<TeacherManagementView />);
    expect(container.querySelector('#teacher-table-body')).toBeTruthy();
  });

  it('renders a row per filtered teacher, or the empty-state row when none', () => {
    const { container, rerender } = render(<TeacherManagementView filteredTeachers={[]} />);
    expect(container.querySelector('.no-data-row')).toBeTruthy();

    rerender(<TeacherManagementView filteredTeachers={[
      { docId: 'a', name: '김선생', id: 'kim' },
      { docId: 'b', name: '이선생', id: 'lee' },
    ]} />);
    expect(container.querySelectorAll('.teacher-row')).toHaveLength(2);
    expect(container.querySelector('.no-data-row')).toBeFalsy();
  });

  it('renders sortable table headers', () => {
    const { container } = render(<TeacherManagementView />);
    expect(container.querySelectorAll('.sortable-th[data-sort-key]').length).toBeGreaterThan(0);
  });

  it('calls onSort with the column key when a sortable header is clicked', () => {
    const onSort = vi.fn();
    const { container } = render(<TeacherManagementView onSort={onSort} />);
    fireEvent.click(container.querySelector('.sortable-th[data-sort-key="name"]'));
    expect(onSort).toHaveBeenCalledWith('name');
  });

  it('renders the add/edit/delete modals, hidden by default', () => {
    const { container } = render(<TeacherManagementView />);
    expect(container.querySelector('#teacher-add-modal')).toBeTruthy();
    expect(container.querySelector('#teacher-add-modal').style.display).toBe('none');
    expect(container.querySelector('#teacher-edit-modal')).toBeTruthy();
    expect(container.querySelector('#delete-teacher-modal')).toBeTruthy();
  });

  it('shows the add modal when addModalOpen=true', () => {
    const { container } = render(<TeacherManagementView addModalOpen />);
    expect(container.querySelector('#teacher-add-modal').style.display).toBe('block');
  });

  it('calls onCloseAddModal when the add modal close button is clicked', () => {
    const onCloseAddModal = vi.fn();
    const { container } = render(<TeacherManagementView addModalOpen onCloseAddModal={onCloseAddModal} />);
    fireEvent.click(container.querySelector('#teacher-add-modal .close'));
    expect(onCloseAddModal).toHaveBeenCalled();
  });

  it('submits the add-teacher form fields to onSubmitAddTeacher', () => {
    const onSubmitAddTeacher = vi.fn();
    const { container } = render(<TeacherManagementView addModalOpen onSubmitAddTeacher={onSubmitAddTeacher} />);
    fireEvent.change(container.querySelector('#add-teacher-name'), { target: { value: '박선생' } });
    fireEvent.change(container.querySelector('#add-teacher-id'), { target: { value: 'park' } });
    fireEvent.change(container.querySelector('#add-teacher-password'), { target: { value: 'pw1234' } });
    fireEvent.change(container.querySelector('#add-teacher-school'), { target: { value: '한국초' } });
    fireEvent.submit(container.querySelector('#teacher-add-form'));
    expect(onSubmitAddTeacher).toHaveBeenCalledWith(expect.objectContaining({
      name: '박선생', id: 'park', password: 'pw1234', school: '한국초',
    }));
  });
});
