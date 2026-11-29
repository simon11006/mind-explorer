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

  it('심리검사 6가지를 모두 보여주고, 빗속의 사람·가족화 날짜를 누르면 그 보고서를 연다', () => {
    const tests = {
      sct: { dateLabel: '09.01', reportId: 'sct1' },
      htp: { dateLabel: '09.02', reportId: 'htp1' },
      pitr: { dateLabel: '09.03', reportId: 'pitr1' },
      kfd: { dateLabel: '09.04', reportId: 'kfd1' },
      personality: { dateLabel: '09.05', reportId: 'p1' },
      relationship: { dateLabel: '09.06', reportId: null },
    };
    window.openPitrTeacherReport = vi.fn();
    window.openKfdTeacherReport = vi.fn();
    const { container, getByText } = render(
      <TeacherStudentsView students={[{ ...SAMPLE_STUDENTS[0], tests }]} studentCount={1} />,
    );
    expect(Array.from(container.querySelectorAll('th.test-col')).map((th) => th.textContent))
      .toEqual(['SCT', 'HTP', '빗속의사람', '가족화', '성격검사', '교우관계']);
    expect(Array.from(container.querySelectorAll('td.test-col')).map((td) => td.textContent))
      .toEqual(['09.01', '09.02', '09.03', '09.04', '09.05', '09.06']);

    fireEvent.click(getByText('09.03'));
    fireEvent.click(getByText('09.04'));
    expect(window.openPitrTeacherReport).toHaveBeenCalledWith('pitr1', { returnTab: 'students' });
    expect(window.openKfdTeacherReport).toHaveBeenCalledWith('kfd1', { returnTab: 'students' });
    delete window.openPitrTeacherReport;
    delete window.openKfdTeacherReport;
  });

  it('학생이 없을 때 안내 칸이 표 전체 너비를 차지한다', () => {
    const { container } = render(<TeacherStudentsView students={[]} />);
    expect(container.querySelector('.students-empty-row td').colSpan)
      .toBe(container.querySelectorAll('thead th').length);
  });
});
