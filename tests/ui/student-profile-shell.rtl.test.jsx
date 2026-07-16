// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';

vi.mock('../../src/app/AppStateContext.jsx', () => ({
  useAppState: () => ({
    currentUser: { grade: '5', class: '2', number: '10', school: 'A초', name: '김민준' },
  }),
}));

vi.mock('../../src/ui/student-profile/useActivityStats.js', () => ({
  useActivityStats: () => ({
    loading: false,
    counts: { emotionCount: 5, sctCount: 2, htpCount: 1, postCount: 3, personalityCount: 1, friendshipCount: 0 },
  }),
}));

vi.mock('../../src/data/student-header-background-repository.js', () => ({
  saveStudentHeaderBackground: vi.fn(async (_student, backgroundId) => backgroundId),
}));

import { StudentProfileShell } from '../../src/ui/student-profile/StudentProfileShell.jsx';

afterEach(cleanup);

describe('StudentProfileShell (RTL)', () => {
  it('renders profile-container', () => {
    const { container } = render(<StudentProfileShell />);
    expect(container.querySelector('.profile-container')).toBeTruthy();
  });

  it('renders student info text from context', () => {
    const { container } = render(<StudentProfileShell />);
    expect(container.textContent).toContain('5학년 2반 10번 학생');
  });

  it('renders 4 tab buttons', () => {
    const { container } = render(<StudentProfileShell />);
    const tabs = container.querySelectorAll('.tab-btn');
    expect(tabs.length).toBe(4);
  });

  it('emotion history tab is active by default', () => {
    const { container } = render(<StudentProfileShell />);
    const activeTab = container.querySelector('.tab-btn.active');
    expect(activeTab).toBeTruthy();
    expect(activeTab.dataset.tab).toBe('emotion-history');
  });

  it('renders settings section with 7 color buttons', () => {
    const { container } = render(<StudentProfileShell />);
    const colorBtns = container.querySelectorAll('.color-btn');
    expect(colorBtns.length).toBe(7);
  });

  it('renders avatar buttons (16 total)', () => {
    const { container } = render(<StudentProfileShell />);
    const avatarBtns = container.querySelectorAll('.avatar-btn');
    expect(avatarBtns.length).toBe(16);
  });

  it('renders six selectable main-screen backgrounds including the exploration map', () => {
    const { container } = render(<StudentProfileShell />);
    const options = container.querySelectorAll('.profile-background-option');
    expect(options).toHaveLength(6);
    expect(container.textContent).toContain('옥상 정원');
    expect(container.textContent).toContain('탐험 지도');
    expect(container.textContent).toContain('노을 언덕');
  });

  it('saves a background as soon as the student selects it', async () => {
    const { container } = render(<StudentProfileShell />);
    const coast = [...container.querySelectorAll('.profile-background-option')]
      .find((option) => option.textContent.includes('바닷가 탐험'));
    fireEvent.click(coast);
    await waitFor(() => expect(coast.getAttribute('aria-pressed')).toBe('true'));
    expect(container.textContent).toContain('메인 화면 배경이 바뀌었어요');
  });

  it('renders activity stats counts from hook', () => {
    const { container } = render(<StudentProfileShell />);
    expect(container.querySelector('#emotion-count').textContent).toBe('5');
    expect(container.querySelector('#sct-count').textContent).toBe('2');
    expect(container.querySelector('#htp-count').textContent).toBe('1');
    expect(container.querySelector('#post-count').textContent).toBe('3');
    expect(container.querySelector('#personality-count').textContent).toBe('1');
  });

  it('renders school and grade/class info in settings', () => {
    const { container } = render(<StudentProfileShell />);
    expect(container.querySelector('#user-school').textContent).toBe('A초');
    expect(container.querySelector('#user-grade-class').textContent).toBe('5학년 2반');
  });

  it('renders user name in settings', () => {
    const { container } = render(<StudentProfileShell />);
    expect(container.querySelector('#user-name-display').textContent).toBe('김민준');
  });

  it('renders 비밀번호 변경 section with password inputs', () => {
    const { container } = render(<StudentProfileShell />);
    expect(container.querySelector('#current-password')).toBeTruthy();
    expect(container.querySelector('#new-password')).toBeTruthy();
    expect(container.querySelector('#confirm-password')).toBeTruthy();
  });

  it('renders logout button', () => {
    const { container } = render(<StudentProfileShell />);
    expect(container.querySelector('#student-profile-logout-btn')).toBeTruthy();
  });
});
