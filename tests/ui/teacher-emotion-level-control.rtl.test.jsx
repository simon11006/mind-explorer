// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherEmotionLevelControl } from '../../src/ui/teacher-emotion-level/TeacherEmotionLevelControl.jsx';

afterEach(cleanup);

const BASE_EMOTIONS = [
  { name: '기쁨', icon: '😊' },
  { name: '슬픔', icon: '😢' },
  { name: '화남', icon: '😠' },
];
const NEXT_EMOTIONS = [
  { name: '당혹감', icon: '😳' },
];

describe('TeacherEmotionLevelControl (RTL)', () => {
  it('renders current level text', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={3} emotions={BASE_EMOTIONS} />
    );
    expect(container.textContent).toContain('현재 3단계');
    expect(container.textContent).toContain('감정 3개');
  });

  it('renders emotion pills for current emotions', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={3} emotions={BASE_EMOTIONS} />
    );
    expect(container.textContent).toContain('기쁨');
    expect(container.textContent).toContain('슬픔');
    expect(container.textContent).toContain('화남');
  });

  it('renders 올리기 and 내리기 buttons', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={3} max={8} emotions={BASE_EMOTIONS} />
    );
    const btns = container.querySelectorAll('button');
    const labels = Array.from(btns).map(b => b.textContent.trim());
    expect(labels).toContain('내리기');
    expect(labels).toContain('올리기');
  });

  it('내리기 button is disabled when level=1', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={1} max={8} emotions={[]} />
    );
    const downBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('내리기'));
    expect(downBtn.disabled).toBe(true);
  });

  it('올리기 button is disabled when level=max', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={8} max={8} emotions={BASE_EMOTIONS} />
    );
    const upBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('올리기'));
    expect(upBtn.disabled).toBe(true);
  });

  it('calls onAdjust(-1) when 내리기 clicked', () => {
    const onAdjust = vi.fn();
    const { container } = render(
      <TeacherEmotionLevelControl level={3} max={8} emotions={BASE_EMOTIONS} onAdjust={onAdjust} />
    );
    const downBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('내리기'));
    fireEvent.click(downBtn);
    expect(onAdjust).toHaveBeenCalledWith(-1);
  });

  it('calls onAdjust(+1) when 올리기 clicked', () => {
    const onAdjust = vi.fn();
    const { container } = render(
      <TeacherEmotionLevelControl level={3} max={8} emotions={BASE_EMOTIONS} onAdjust={onAdjust} />
    );
    const upBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('올리기'));
    fireEvent.click(upBtn);
    expect(onAdjust).toHaveBeenCalledWith(1);
  });

  it('does not render showPrompt block when showPrompt=false', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={3} emotions={BASE_EMOTIONS} showPrompt={false} />
    );
    expect(container.textContent).not.toContain('새 학기예요');
  });

  it('renders new semester prompt when showPrompt=true', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={3} emotions={BASE_EMOTIONS} showPrompt={true} />
    );
    expect(container.textContent).toContain('새 학기예요');
    expect(container.textContent).toContain('한 단계 올리기');
    expect(container.textContent).toContain('이번 학기 그대로');
  });

  it('calls onRaisePrompt when 한 단계 올리기 clicked', () => {
    const onRaisePrompt = vi.fn();
    const { container } = render(
      <TeacherEmotionLevelControl level={3} emotions={BASE_EMOTIONS} showPrompt={true} onRaisePrompt={onRaisePrompt} />
    );
    const raiseBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('한 단계 올리기'));
    fireEvent.click(raiseBtn);
    expect(onRaisePrompt).toHaveBeenCalledTimes(1);
  });

  it('calls onDismissPrompt when 이번 학기 그대로 clicked', () => {
    const onDismissPrompt = vi.fn();
    const { container } = render(
      <TeacherEmotionLevelControl level={3} emotions={BASE_EMOTIONS} showPrompt={true} onDismissPrompt={onDismissPrompt} />
    );
    const dismissBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('이번 학기 그대로'));
    fireEvent.click(dismissBtn);
    expect(onDismissPrompt).toHaveBeenCalledTimes(1);
  });

  it('renders next level emotions hint', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={3} emotions={BASE_EMOTIONS} next={NEXT_EMOTIONS} />
    );
    expect(container.textContent).toContain('당혹감');
    expect(container.textContent).toContain('다음 단계에서 새로 배울 감정');
  });

  it('renders max level message when no next emotions', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={8} max={8} emotions={BASE_EMOTIONS} next={[]} />
    );
    expect(container.textContent).toContain('최고 단계');
  });

  it('renders progressSummary when provided', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={3} emotions={BASE_EMOTIONS} progressSummary={{ completed: 5, names: ['김민준', '이서연'] }} />
    );
    expect(container.textContent).toContain('5명');
    expect(container.textContent).toContain('김민준');
  });
});
