// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import { SctModuleShell } from '../../src/ui/sct-module/SctModuleShell.jsx';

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
  // localStorage is unavailable in this test environment; useSctFlow() catches the
  // lookup failure and falls back to grade '3' (16 questions), which these tests rely on.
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
    expect(container.querySelector('#total-questions').textContent).toBe('16'); // grade 3 => 16 questions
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
    expect(window.SCTState.selectedQuestions.length).toBe(16);
    fireEvent.change(container.querySelector('#sct-answer'), { target: { value: '답변1' } });
    expect(Object.values(window.SCTState.answers)).toContain('답변1');
  });

  it('reaching the last question and answering it shows the complete screen', () => {
    const { container } = render(<SctModuleShell />);
    fireEvent.click(container.querySelector('#start-sct'));
    for (let i = 0; i < 16; i++) {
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
    for (let i = 0; i < 16; i++) {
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
