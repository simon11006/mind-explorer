// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherSchoolMgmtView } from '../../src/ui/teacher-school-mgmt/TeacherSchoolMgmtView.jsx';

afterEach(cleanup);

const SAMPLE_CARDS = [
  { school: 'A초등학교', teachers: 5, students: 120, grades: [1, 2, 3, 4, 5, 6], classes: 18 },
  { school: 'B중학교', teachers: 8, students: 200, grades: [1, 2, 3], classes: 24 },
];

describe('TeacherSchoolMgmtView (RTL)', () => {
  it('renders access denied message when accessDenied=true', () => {
    const { container } = render(<TeacherSchoolMgmtView accessDenied={true} />);
    expect(container.querySelector('.access-denied')).toBeTruthy();
    expect(container.textContent).toContain('접근 권한이 없습니다');
  });

  it('renders school management container in normal mode', () => {
    const { container } = render(<TeacherSchoolMgmtView />);
    expect(container.querySelector('.school-management-container')).toBeTruthy();
  });

  it('renders 학교/학급 관리 heading', () => {
    const { container } = render(<TeacherSchoolMgmtView />);
    expect(container.textContent).toContain('학교/학급 관리');
  });

  it('renders loading spinner when no school cards', () => {
    const { container } = render(<TeacherSchoolMgmtView schoolCards={[]} />);
    expect(container.querySelector('.loading-spinner')).toBeTruthy();
  });

  it('renders school cards when provided', () => {
    const { container } = render(<TeacherSchoolMgmtView schoolCards={SAMPLE_CARDS} />);
    const cards = container.querySelectorAll('.school-card');
    expect(cards.length).toBe(2);
  });

  it('renders school names and stats', () => {
    const { container } = render(<TeacherSchoolMgmtView schoolCards={SAMPLE_CARDS} />);
    expect(container.textContent).toContain('A초등학교');
    expect(container.textContent).toContain('B중학교');
    expect(container.textContent).toContain('120');
    expect(container.textContent).toContain('200');
  });

  it('calls onDeleteSchool when delete button clicked', () => {
    const onDeleteSchool = vi.fn();
    const { container } = render(<TeacherSchoolMgmtView schoolCards={SAMPLE_CARDS} onDeleteSchool={onDeleteSchool} />);
    const deleteBtn = container.querySelector('.school-card .btn-danger');
    fireEvent.click(deleteBtn);
    expect(onDeleteSchool).toHaveBeenCalledWith('A초등학교');
  });

  it('renders 교사 이전 and 학생 이전 tool buttons', () => {
    const { container } = render(<TeacherSchoolMgmtView />);
    expect(container.textContent).toContain('교사 이전');
    expect(container.textContent).toContain('학생 이전');
  });

  it('calls onOpenTeacherTransfer when 교사 이전 clicked', () => {
    const onOpenTeacherTransfer = vi.fn();
    const { container } = render(<TeacherSchoolMgmtView onOpenTeacherTransfer={onOpenTeacherTransfer} />);
    const btn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('교사 이전'));
    fireEvent.click(btn);
    expect(onOpenTeacherTransfer).toHaveBeenCalledTimes(1);
  });
});
