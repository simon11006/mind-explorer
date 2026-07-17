// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { PersonalityTeacherReportView } from '../../src/ui/personality-teacher-report/PersonalityTeacherReportView.jsx';

const REPORT_HTML = `
  <div class="personality-professional-report">
    <div class="analysis-section">
      <div class="profile-grid"><div>차트</div></div>
    </div>
    <div class="analysis-section"><h2>3. 교실에서 예상되는 모습</h2></div>
  </div>
`;

afterEach(cleanup);

describe('PersonalityTeacherReportView', () => {
  it('answers가 있으면 .profile-grid를 담은 섹션 바로 뒤에 insight 패널을 삽입한다', () => {
    const { container } = render(
      <PersonalityTeacherReportView html={REPORT_HTML} answers={Array(60).fill(4)} />,
    );
    const sections = [...container.querySelectorAll('.analysis-section, .personality-insight-slot')];
    const domainIndex = sections.findIndex((el) => el.querySelector?.('.profile-grid'));
    const slotIndex = sections.findIndex((el) => el.className === 'personality-insight-slot');
    expect(domainIndex).toBeGreaterThanOrEqual(0);
    expect(slotIndex).toBe(domainIndex + 1);
    expect(container.querySelector('.personality-insight-slot .pi-reliability')).toBeTruthy();
    expect(container.querySelector('.personality-insight-slot .pi-facet-section')).toBeTruthy();
  });

  it('answers가 없으면(구 보고서) 패널을 삽입하지 않는다', () => {
    const { container } = render(<PersonalityTeacherReportView html={REPORT_HTML} answers={undefined} />);
    expect(container.querySelector('.personality-insight-slot')).toBeNull();
  });

  it('.profile-grid 앵커가 없는 html에는 패널을 삽입하지 않는다', () => {
    const { container } = render(
      <PersonalityTeacherReportView html="<div>로딩 중</div>" answers={Array(60).fill(3)} />,
    );
    expect(container.querySelector('.personality-insight-slot')).toBeNull();
  });

  it('classic이 만든 raw html을 teacher-report-html 클래스로 그대로 렌더한다', () => {
    const { container } = render(<PersonalityTeacherReportView html={REPORT_HTML} answers={[]} />);
    expect(container.querySelector('.teacher-report-html')).toBeTruthy();
    expect(container.querySelector('.personality-professional-report')).toBeTruthy();
  });
});
