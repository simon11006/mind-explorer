// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { SctTeacherReportView } from '../../src/ui/teacher-sct-report/SctTeacherReportView.jsx';

afterEach(cleanup);

const BASE_PROPS = {
  loading: false,
  testId: 'test-001',
  student: { grade: '4', class: '1', number: 1, name: '김탐험', school: '탐험초' },
  testDateText: '2026년 6월 23일',
  analysisDateText: '2026년 6월 23일',
  totalScore: 7,
  riskText: '건강함',
  riskColor: '#8BC34A',
  riskDescription: '대부분 영역에서 적절한 적응',
  overallAssessmentText: '학생은 전반적으로 건강합니다.',
  overallAssessmentPending: false,
  domains: [
    { key: 'family', icon: '🏠', title: '가족 관계', score: 7, levelColor: '#8BC34A', analysis: '가족과 친밀합니다.', recommendations: '계속 지지해주세요.' },
    { key: 'social', icon: '👥', title: '사회 관계', score: 6, levelColor: '#FFC107', analysis: '친구가 많습니다.', recommendations: '협동 활동을 늘려주세요.' },
  ],
  notableResponses: [
    { question: '나는 _____ 할 때 가장 행복하다', answer: '가족과 있을 때', reason: '긍정적 표현 (건강한 반응)', priorityClass: 'positive', priorityIcon: '💡' },
  ],
  homeSupportHtml: '<div class="support-item">가족 식사 시간을 늘려주세요</div>',
};

describe('SctTeacherReportView (RTL)', () => {
  it('renders the printable report root with the print-contract class', () => {
    const { container } = render(<SctTeacherReportView {...BASE_PROPS} />);
    expect(container.querySelector('.sct-result-report')).toBeTruthy();
    expect(container.querySelector('#sct-printable-area')).toBeTruthy();
  });

  it('renders the loading screen instead when loading=true', () => {
    const { container } = render(<SctTeacherReportView loading studentName="김탐험" />);
    expect(container.querySelector('.test-analysis-loading')).toBeTruthy();
    expect(container.querySelector('.sct-result-report')).toBeFalsy();
    expect(container.textContent).toContain('김탐험');
  });

  it('renders student info and risk score', () => {
    const { container } = render(<SctTeacherReportView {...BASE_PROPS} />);
    expect(container.textContent).toContain('4학년 1반 1번 김탐험');
    expect(container.textContent).toContain('7');
    expect(container.textContent).toContain('건강함');
  });

  it('renders domain cards', () => {
    const { container } = render(<SctTeacherReportView {...BASE_PROPS} />);
    expect(container.textContent).toContain('가족 관계');
    expect(container.textContent).toContain('사회 관계');
    expect(container.querySelectorAll('.domain-card')).toHaveLength(2);
  });

  it('renders notable responses', () => {
    const { container } = render(<SctTeacherReportView {...BASE_PROPS} />);
    expect(container.textContent).toContain('가족과 있을 때');
  });

  it('renders the pending-analysis box when overallAssessmentPending is true', () => {
    const { container } = render(<SctTeacherReportView {...BASE_PROPS} overallAssessmentPending overallAssessmentText="AI가 분석하고 있습니다" />);
    expect(container.querySelector('.bx-brain')).toBeTruthy();
  });

  it('renders home support HTML passthrough', () => {
    const { container } = render(<SctTeacherReportView {...BASE_PROPS} />);
    expect(container.querySelector('.support-item')).toBeTruthy();
  });

  it('calls onBack when the back button is clicked', () => {
    const onBack = vi.fn();
    const { getByText } = render(<SctTeacherReportView {...BASE_PROPS} onBack={onBack} />);
    fireEvent.click(getByText('목록으로'));
    expect(onBack).toHaveBeenCalled();
  });

  it('calls onPrint/onDownload/onRegenerate from header buttons', () => {
    const onPrint = vi.fn();
    const onDownload = vi.fn();
    const onRegenerate = vi.fn();
    const { getByText } = render(
      <SctTeacherReportView {...BASE_PROPS} onPrint={onPrint} onDownload={onDownload} onRegenerate={onRegenerate} />
    );
    fireEvent.click(getByText('인쇄'));
    fireEvent.click(getByText('응답 다운로드'));
    fireEvent.click(getByText('재분석'));
    expect(onPrint).toHaveBeenCalled();
    expect(onDownload).toHaveBeenCalled();
    expect(onRegenerate).toHaveBeenCalled();
  });
});
