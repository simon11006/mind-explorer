// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { StudentRecords } from '../../src/ui/student-records/StudentRecords.jsx';

afterEach(cleanup);

const SAMPLE_DATA = {
  emotions: [
    { name: '기쁨', date: '2026-06-01' },
    { name: '슬픔', date: '2026-06-10' },
  ],
  tests: {
    sct: [{ createdAt: '2026-05-01' }],
    htp: [],
    personality: [{ createdAt: '2026-04-01' }],
    relationship: [],
    kfd: [],
    pitr: [],
    drawing: [],
  },
  learningProgress: [
    { level: 2, completedAt: '2026-05-01' },
    { level: 3, completedAt: '2026-06-01' },
  ],
};

describe('StudentRecords (RTL)', () => {
  it('renders loading state', () => {
    const { container } = render(<StudentRecords loading />);
    expect(container.textContent).toContain('불러오는 중');
    expect(container.querySelector('.sr-root--loading')).toBeTruthy();
  });

  it('renders error state with message', () => {
    const { container } = render(<StudentRecords error="네트워크 오류" />);
    expect(container.textContent).toContain('불러오지 못했어요');
    expect(container.textContent).toContain('네트워크 오류');
    expect(container.querySelector('.sr-root--error')).toBeTruthy();
  });

  it('does not repeat the record summary heading inside the combined card', () => {
    const { container } = render(<StudentRecords data={SAMPLE_DATA} />);
    expect(container.textContent).not.toContain('내 기록 요약');
    expect(container.textContent).not.toContain('감정과 검사 활동을 한눈에 살펴봐요.');
  });

  it('renders emotion count stat tile', () => {
    const { container } = render(<StudentRecords data={SAMPLE_DATA} />);
    expect(container.textContent).toContain('감정 기록');
    expect(container.textContent).toContain('2개');
  });

  it('renders completed tests count stat tile', () => {
    const { container } = render(<StudentRecords data={SAMPLE_DATA} />);
    expect(container.textContent).toContain('완료한 검사');
    expect(container.textContent).toContain('2개');
  });

  it('renders test row items', () => {
    const { container } = render(<StudentRecords data={SAMPLE_DATA} />);
    const testItems = container.querySelectorAll('.sr-test');
    expect(testItems.length).toBeGreaterThan(0);
  });

  it('uses the same card styling and requested label line breaks for every test', () => {
    const { container } = render(<StudentRecords data={SAMPLE_DATA} />);
    const worry = [...container.querySelectorAll('.sr-test')].find((item) => item.textContent.includes('고민 망원경'));
    expect(worry).toBeTruthy();
    expect(worry.classList.contains('sr-test--done')).toBe(false);
    expect(container.querySelectorAll('.sr-test-name br')).toHaveLength(3);
  });

  it('renders sr-root with aria-label when data provided', () => {
    const { container } = render(<StudentRecords data={SAMPLE_DATA} />);
    const root = container.querySelector('[aria-label="내 기록 요약"]');
    expect(root).toBeTruthy();
  });

  it('renders loading when data is undefined', () => {
    const { container } = render(<StudentRecords />);
    const summary = container.querySelector('.sr-root');
    expect(summary).toBeTruthy();
    expect(container.textContent).toContain('감정 기록');
  });

});
