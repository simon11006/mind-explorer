// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherStudentsView } from '../../src/ui/teacher-students/TeacherStudentsView.jsx';

afterEach(cleanup);

const SAMPLE_STUDENTS = [
  { id: 's1', number: 1, name: '김민준', genderClass: 'male', genderLabel: '남', emotion: null, lastDateLabel: '2026-06-01', totalCount: 5, tests: {}, statusClass: 'good', statusText: '양호', statusTooltip: '', rowIndex: 0, loading: false },
  { id: 's2', number: 2, name: '이서연', genderClass: 'female', genderLabel: '여', emotion: { icon: '😊', label: '기쁨', category: 'happy' }, lastDateLabel: '2026-06-10', totalCount: 12, tests: {}, statusClass: 'excellent', statusText: '우수', statusTooltip: '', rowIndex: 1, loading: false },
];

describe('TeacherStudentsView (RTL)', () => {
  it('renders needsFilter placeholder when needsFilter=true', () => {
    const { container } = render(<TeacherStudentsView needsFilter={true} />);
    expect(container.textContent).toContain('학교, 학년, 반을 선택해주세요');
    expect(container.querySelector('.student-table')).toBeFalsy();
  });

  it('renders students-management container in normal mode', () => {
    const { container } = render(<TeacherStudentsView />);
    expect(container.querySelector('.students-management')).toBeTruthy();
  });

  it('renders 학생 관리 heading', () => {
    const { container } = render(<TeacherStudentsView />);
    expect(container.textContent).toContain('학생 관리');
  });

  it('renders 4 stat cards', () => {
    const { container } = render(<TeacherStudentsView />);
    const statCards = container.querySelectorAll('.stat-card');
    expect(statCards.length).toBe(4);
  });

  it('renders studentCount in first stat card', () => {
    const { container } = render(<TeacherStudentsView studentCount={30} />);
    expect(container.textContent).toContain('30');
    expect(container.textContent).toContain('전체 학생');
  });

  it('renders search input', () => {
    const { container } = render(<TeacherStudentsView />);
    const searchInput = container.querySelector('#student-search');
    expect(searchInput).toBeTruthy();
    expect(searchInput.placeholder).toContain('이름');
  });

  it('renders student table with column headers', () => {
    const { container } = render(<TeacherStudentsView />);
    const table = container.querySelector('.student-table');
    expect(table).toBeTruthy();
    expect(container.textContent).toContain('번호');
    expect(container.textContent).toContain('이름');
    expect(container.textContent).toContain('성별');
  });

  it('renders student rows when students provided', () => {
    const { container } = render(<TeacherStudentsView students={SAMPLE_STUDENTS} studentCount={2} />);
    const rows = container.querySelectorAll('.student-row');
    expect(rows.length).toBe(2);
    expect(container.textContent).toContain('김민준');
    expect(container.textContent).toContain('이서연');
  });

  it('renders empty state row when no students', () => {
    const { container } = render(<TeacherStudentsView students={[]} />);
    expect(container.querySelector('.students-empty-row')).toBeTruthy();
    expect(container.textContent).toContain('등록된 학생이 없습니다');
  });

  it('calls onShowBulkUpload when 학생 등록 button clicked', () => {
    const onShowBulkUpload = vi.fn();
    const { container } = render(<TeacherStudentsView onShowBulkUpload={onShowBulkUpload} />);
    const uploadBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('학생 등록'));
    fireEvent.click(uploadBtn);
    expect(onShowBulkUpload).toHaveBeenCalledTimes(1);
  });
});
