// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import { SctModuleShell } from '../../src/ui/sct-module/SctModuleShell.jsx';
import { SCT_QUESTION_COUNTS } from '../../src/data/sct-analysis-helpers.js';

// localStorage가 없는 테스트 환경에서 useSctFlow()는 학년 조회에 실패해 '3'으로 폴백한다.
// 하드코딩 대신 단일 출처(SCT_QUESTION_COUNTS)를 참조해, 문항 수 정책이 바뀌어도
// 테스트가 자동으로 따라가게 한다.
const GRADE3_COUNT = SCT_QUESTION_COUNTS['3'];

afterEach(() => {
  cleanup();
  delete window.resetSctFlow;
  delete window.sctFlowGoToQuestion;
  delete window.SCTState;
  delete window.showSctResults;
  delete window.handleSctDuringTest;
  delete window.getSCTQuestions;
  window.alert = undefined;
});

beforeEach(() => {
  window.alert = vi.fn();
});

describe('SctModuleShell (RTL)', () => {
  it('renders sct-intro visible and question/complete hidden by default', () => {
    const { container } = render(<SctModuleShell />);
    expect(container.querySelector('#sct-intro').className).not.toContain('hidden');
    expect(container.querySelector('#sct-question').className).toContain('hidden');
    expect(container.querySelector('#sct-complete').className).toContain('hidden');
    expect(container.querySelector('#sct-result').className).toContain('hidden');
  });

  it('clicking start-sct moves to the question screen with a question rendered', () => {
    const { container } = render(<SctModuleShell />);
    fireEvent.click(container.querySelector('#start-sct'));
    expect(container.querySelector('#sct-intro').className).toContain('hidden');
    expect(container.querySelector('#sct-question').className).not.toContain('hidden');
    expect(container.querySelector('#sct-question-text').textContent.length).toBeGreaterThan(0);
    expect(container.querySelector('#total-questions').textContent).toBe(String(GRADE3_COUNT));
  });

  it('clicking next without an answer shows an alert and does not advance', () => {
    const { container } = render(<SctModuleShell />);
    fireEvent.click(container.querySelector('#start-sct'));
    fireEvent.click(container.querySelector('#next-question'));
    expect(window.alert).toHaveBeenCalled();
    expect(container.querySelector('#current-question').textContent).toBe('1');
  });

  it('typing an answer and clicking next advances to question 2', () => {
    const { container } = render(<SctModuleShell />);
    fireEvent.click(container.querySelector('#start-sct'));
    fireEvent.change(container.querySelector('#sct-answer'), { target: { value: '테스트 답변' } });
    fireEvent.click(container.querySelector('#next-question'));
    expect(container.querySelector('#current-question').textContent).toBe('2');
  });

  it('mirrors answers/selectedQuestions/currentQuestionIndex into window.SCTState', () => {
    window.SCTState = {};
    const { container } = render(<SctModuleShell />);
    fireEvent.click(container.querySelector('#start-sct'));
    expect(window.SCTState.selectedQuestions.length).toBe(GRADE3_COUNT);
    fireEvent.change(container.querySelector('#sct-answer'), { target: { value: '답변1' } });
    expect(Object.values(window.SCTState.answers)).toContain('답변1');
  });

  it('reaching the last question and answering it shows the complete screen', () => {
    const { container } = render(<SctModuleShell />);
    fireEvent.click(container.querySelector('#start-sct'));
    for (let i = 0; i < GRADE3_COUNT; i++) {
      fireEvent.change(container.querySelector('#sct-answer'), { target: { value: `답변${i}` } });
      fireEvent.click(container.querySelector('#next-question'));
    }
    expect(container.querySelector('#sct-complete').className).not.toContain('hidden');
    expect(container.querySelector('#sct-question').className).toContain('hidden');
  });

  it('clicking 결과 분석 on the complete screen calls window.showSctResults', () => {
    window.showSctResults = vi.fn();
    const { container } = render(<SctModuleShell />);
    fireEvent.click(container.querySelector('#start-sct'));
    for (let i = 0; i < GRADE3_COUNT; i++) {
      fireEvent.change(container.querySelector('#sct-answer'), { target: { value: `답변${i}` } });
      fireEvent.click(container.querySelector('#next-question'));
    }
    fireEvent.click(container.querySelector('#show-sct-result'));
    expect(window.showSctResults).toHaveBeenCalledTimes(1);
  });

  it('clicking sct-question-back-btn calls window.handleSctDuringTest', () => {
    window.handleSctDuringTest = vi.fn();
    const { container } = render(<SctModuleShell />);
    fireEvent.click(container.querySelector('#start-sct'));
    fireEvent.click(container.querySelector('#sct-question-back-btn'));
    expect(window.handleSctDuringTest).toHaveBeenCalledTimes(1);
  });

  it('registers window.resetSctFlow and window.sctFlowGoToQuestion bridges', () => {
    render(<SctModuleShell />);
    expect(typeof window.resetSctFlow).toBe('function');
    expect(typeof window.sctFlowGoToQuestion).toBe('function');
  });

  it('window.resetSctFlow resets back to the intro screen', () => {
    const { container } = render(<SctModuleShell />);
    fireEvent.click(container.querySelector('#start-sct'));
    expect(container.querySelector('#sct-question').className).not.toContain('hidden');
    act(() => { window.resetSctFlow(); });
    expect(container.querySelector('#sct-intro').className).not.toContain('hidden');
    expect(container.querySelector('#sct-question').className).toContain('hidden');
  });

  it('window.sctFlowGoToQuestion jumps back to the question screen at a given index', () => {
    const { container } = render(<SctModuleShell />);
    fireEvent.click(container.querySelector('#start-sct'));
    fireEvent.change(container.querySelector('#sct-answer'), { target: { value: 'a' } });
    fireEvent.click(container.querySelector('#next-question'));
    act(() => { window.resetSctFlow(); }); // simulate having moved on, then invalid-answer retry jumps back
    act(() => { window.sctFlowGoToQuestion(0); });
    expect(container.querySelector('#sct-question').className).not.toContain('hidden');
    expect(container.querySelector('#current-question').textContent).toBe('1');
  });
});
