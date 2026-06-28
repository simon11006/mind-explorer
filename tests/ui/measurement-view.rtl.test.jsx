// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { MeasurementView } from '../../src/ui/measurement/MeasurementView.jsx';

afterEach(cleanup);

const SAMPLE_EMOTIONS = [
  { studentId: 's1', name: '김민준', emotion: { family: 'joy', name: '기쁨' }, intensity: 3, date: '2026-06-01' },
  { studentId: 's1', name: '김민준', emotion: { family: 'sad', name: '슬픔' }, intensity: 4, date: '2026-06-02' },
  { studentId: 's2', name: '이서연', emotion: { family: 'calm', name: '편안' }, intensity: 2, date: '2026-06-01' },
  { studentId: 's2', name: '이서연', emotion: { family: 'joy', name: '기쁨' }, intensity: 5, date: '2026-06-03' },
];

describe('MeasurementView (RTL)', () => {
  it('renders measurement-view container', () => {
    const { container } = render(<MeasurementView emotions={[]} />);
    expect(container.querySelector('.measurement-view')).toBeTruthy();
  });

  it('renders disclaimer text', () => {
    const { container } = render(<MeasurementView emotions={[]} />);
    expect(container.textContent).toContain('진단이 아니라');
  });

  it('renders 4 summary cards', () => {
    const { container } = render(<MeasurementView emotions={SAMPLE_EMOTIONS} />);
    const cards = container.querySelectorAll('.mm-card');
    expect(cards.length).toBe(4);
  });

  it('renders summary card labels', () => {
    const { container } = render(<MeasurementView emotions={SAMPLE_EMOTIONS} />);
    expect(container.textContent).toContain('학생 평균 감정 어휘 수');
    expect(container.textContent).toContain('강도 완화·심화 학생');
    expect(container.textContent).toContain('살펴볼 신호가 있는 학생');
    expect(container.textContent).toContain('학생 수');
  });

  it('renders emotion family distribution bars', () => {
    const { container } = render(<MeasurementView emotions={SAMPLE_EMOTIONS} />);
    const bars = container.querySelectorAll('.mm-fam-row');
    expect(bars.length).toBe(6);
  });

  it('renders family bar labels including 기쁨 and 슬픔', () => {
    const { container } = render(<MeasurementView emotions={SAMPLE_EMOTIONS} />);
    expect(container.textContent).toContain('기쁨');
    expect(container.textContent).toContain('슬픔');
    expect(container.textContent).toContain('편안');
  });

  it('renders student rows table with headers', () => {
    const { container } = render(<MeasurementView emotions={SAMPLE_EMOTIONS} />);
    const table = container.querySelector('.mm-table');
    expect(table).toBeTruthy();
    expect(container.textContent).toContain('감정 어휘');
    expect(container.textContent).toContain('살펴볼 신호');
  });

  it('renders student rows for each student', () => {
    const { container } = render(<MeasurementView emotions={SAMPLE_EMOTIONS} />);
    expect(container.textContent).toContain('김민준');
    expect(container.textContent).toContain('이서연');
  });

  it('renders empty state row when no emotions', () => {
    const { container } = render(<MeasurementView emotions={[]} />);
    expect(container.querySelector('.mm-empty')).toBeTruthy();
    expect(container.textContent).toContain('표시할 데이터가 없습니다');
  });
});
