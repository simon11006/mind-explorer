// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { TeacherReportHtmlView } from '../../src/ui/teacher-report-html/TeacherReportHtmlView.jsx';

afterEach(cleanup);

describe('TeacherReportHtmlView (RTL)', () => {
  it('renders the wrapper div', () => {
    const { container } = render(<TeacherReportHtmlView html="<p>hello</p>" />);
    expect(container.querySelector('.teacher-report-html')).toBeTruthy();
  });

  it('renders the provided html as-is', () => {
    const { container } = render(<TeacherReportHtmlView html="<h1>제목</h1><p>본문</p>" />);
    expect(container.querySelector('h1').textContent).toBe('제목');
    expect(container.querySelector('p').textContent).toBe('본문');
  });

  it('renders an empty wrapper when html is omitted', () => {
    const { container } = render(<TeacherReportHtmlView />);
    expect(container.querySelector('.teacher-report-html').innerHTML).toBe('');
  });
});
