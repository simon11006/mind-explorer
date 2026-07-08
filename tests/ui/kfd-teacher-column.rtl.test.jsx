// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';

const mockUseKfdStatuses = vi.fn();
vi.mock('../../src/ui/teacher-tests/useKfdStatuses.js', () => ({
  useKfdStatuses: (...args) => mockUseKfdStatuses(...args),
}));

const { TeacherTestsView } = await import('../../src/ui/teacher-tests/TeacherTestsView.jsx');

afterEach(cleanup);

const SAMPLE_STATS = (studentTestStatus) => ({
  totalStudents: 3,
  sctCompleted: 0,
  htpCompleted: 0,
  personalityCompleted: 0,
  highRiskStudents: 0,
  priorityStudents: [],
  studentTestStatus,
});

const STUDENTS = [
  { id: 's1', number: 1, name: '결과보기학생', school: 'A초', grade: '4', class: '1' },
  { id: 's2', number: 2, name: '미생성학생', school: 'A초', grade: '4', class: '1' },
  { id: 's3', number: 3, name: '미완료학생', school: 'A초', grade: '4', class: '1' },
];

const BASE_STATUS = {
  sct: false, htp: false, sctReportGenerated: false, htpReportGenerated: false,
  comprehensiveReportGenerated: false, personalityCompleted: false, personalityTeacherReportGenerated: false,
};

describe('TeacherTestsView KFD columns', () => {
  it('완료+리포트 생성된 학생은 위험도 배지와 결과보기 버튼을 보여준다', () => {
    mockUseKfdStatuses.mockReturnValue({
      loading: false,
      statuses: {
        1: { kfd: true, kfdTest: { id: 'kfd1' }, kfdReportGenerated: true, kfdRiskLevel: 'good' },
      },
    });
    const stats = SAMPLE_STATS({ 1: BASE_STATUS, 2: BASE_STATUS, 3: BASE_STATUS });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={STUDENTS} />
    );
    const row = container.querySelector('tr[data-student-number="1"]');
    expect(row.textContent).toContain('결과보기');
    expect(row.textContent).toContain('건강함');
  });

  it('KFD 검사를 하지 않은 학생은 "-"/미완료로 표시된다', () => {
    mockUseKfdStatuses.mockReturnValue({ loading: false, statuses: {} });
    const stats = SAMPLE_STATS({ 1: BASE_STATUS, 2: BASE_STATUS, 3: BASE_STATUS });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={STUDENTS} />
    );
    const row = container.querySelector('tr[data-student-number="3"]');
    expect(row.textContent).toContain('미완료');
    expect(row.querySelectorAll('.not-available').length).toBeGreaterThan(0);
  });

  it('완료했지만 리포트가 없는 학생은 생성 버튼을 보여준다', () => {
    mockUseKfdStatuses.mockReturnValue({
      loading: false,
      statuses: {
        2: { kfd: true, kfdTest: { id: 'kfd2' }, kfdReportGenerated: false, kfdRiskLevel: null },
      },
    });
    const stats = SAMPLE_STATS({ 1: BASE_STATUS, 2: BASE_STATUS, 3: BASE_STATUS });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={STUDENTS} />
    );
    const row = container.querySelector('tr[data-student-number="2"]');
    expect(row.textContent).toContain('생성');
    expect(row.textContent).not.toContain('결과보기');
  });

  it('onOpenKfdReport 콜백이 결과보기 버튼 클릭 시 testId와 함께 호출된다', () => {
    mockUseKfdStatuses.mockReturnValue({
      loading: false,
      statuses: {
        1: { kfd: true, kfdTest: { id: 'kfd1' }, kfdReportGenerated: true, kfdRiskLevel: 'good' },
      },
    });
    const onOpenKfdReport = vi.fn();
    const stats = SAMPLE_STATS({ 1: BASE_STATUS, 2: BASE_STATUS, 3: BASE_STATUS });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={STUDENTS} onOpenKfdReport={onOpenKfdReport} />
    );
    const row = container.querySelector('tr[data-student-number="1"]');
    const btn = Array.from(row.querySelectorAll('button')).find((b) => b.textContent.includes('결과보기'));
    btn.click();
    expect(onOpenKfdReport).toHaveBeenCalledWith('kfd1');
  });

  it('테이블 헤더에 KFD 검사/위험도 열이 있다', () => {
    mockUseKfdStatuses.mockReturnValue({ loading: false, statuses: {} });
    const stats = SAMPLE_STATS({});
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={[]} />
    );
    expect(container.textContent).toContain('빗속의 나');
    expect(container.textContent).toContain('가족그림탐험');
    expect(container.querySelectorAll('.test-status-table thead th')).toHaveLength(15);
  });
});
