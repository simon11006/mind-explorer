// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { SctResultView } from '../../src/ui/sct-result/SctResultView.jsx';

afterEach(cleanup);

const BASE_PROPS = {
  testId: 'test-001',
  studentName: '김탐험',
  dateString: '2026-06-27',
  titleText: 'SCT 검사 결과',
  summaryText: '종합 요약 내용입니다.',
  regions: [
    { id: 'r1', label: '가족', score: 80, levelClass: 'treasure', entries: ['항목1'] },
  ],
  journalEntries: [
    { id: 'r1', label: '가족', score: 80, levelClass: 'treasure', items: [{ sentence: '나의 가족은', completion: '행복합니다' }] },
  ],
  strengths: ['열정', '친절함'],
  suggestions: ['매일 일기쓰기'],
};

describe('SctResultView (RTL)', () => {
  it('renders the explorer-result container', () => {
    const { container } = render(<SctResultView {...BASE_PROPS} />);
    expect(container.querySelector('.explorer-result')).toBeTruthy();
  });

  it('renders student name in title when titleText is absent', () => {
    const { container } = render(<SctResultView {...BASE_PROPS} titleText={undefined} />);
    expect(container.textContent).toContain('김탐험');
  });

  it('renders provided titleText', () => {
    const { container } = render(<SctResultView {...BASE_PROPS} />);
    expect(container.textContent).toContain('SCT 검사 결과');
  });

  it('renders summary text', () => {
    const { container } = render(<SctResultView {...BASE_PROPS} />);
    expect(container.textContent).toContain('종합 요약 내용입니다.');
  });

  it('renders reanalyze button with id', () => {
    const { container } = render(<SctResultView {...BASE_PROPS} />);
    expect(container.querySelector('#sct-reanalyze-btn')).toBeTruthy();
  });

  it('renders strengths list', () => {
    const { container } = render(<SctResultView {...BASE_PROPS} />);
    expect(container.textContent).toContain('열정');
    expect(container.textContent).toContain('친절함');
  });

  it('renders suggestions list', () => {
    const { container } = render(<SctResultView {...BASE_PROPS} />);
    expect(container.textContent).toContain('매일 일기쓰기');
  });

  it('renders reflection form with save button', () => {
    const { container } = render(<SctResultView {...BASE_PROPS} />);
    expect(container.querySelector('#save-sct-reflection')).toBeTruthy();
  });

  it('renders an empty action-buttons slot for sct-module.js to fill', () => {
    const { container } = render(<SctResultView {...BASE_PROPS} />);
    const slot = container.querySelector('#sct-result-actions-slot');
    expect(slot).toBeTruthy();
    expect(slot.innerHTML).toBe('');
  });
});
