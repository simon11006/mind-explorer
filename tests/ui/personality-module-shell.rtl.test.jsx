// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import { PersonalityModuleShell } from '../../src/ui/personality-module/PersonalityModuleShell.jsx';

afterEach(() => {
  cleanup();
  delete window.resetPersonalityFlow;
  delete window.PersonalityModule;
  delete window.showPersonalityResult;
  delete window.immediateReturnToDashboardFromPersonality;
  window.alert = undefined;
  window.confirm = undefined;
});

beforeEach(() => {
  window.alert = vi.fn();
  window.confirm = vi.fn(() => true);
});

function selectOption(container, value) {
  const btn = container.querySelector(`.personality-options .personality-option-btn[data-value="${value}"]`);
  fireEvent.click(btn);
}

describe('PersonalityModuleShell (RTL)', () => {
  it('renders personality-intro visible and question/complete hidden by default', () => {
    const { container } = render(<PersonalityModuleShell />);
    expect(container.querySelector('#personality-intro').className).not.toContain('hidden');
    expect(container.querySelector('#personality-question').className).toContain('hidden');
    expect(container.querySelector('#personality-complete').className).toContain('hidden');
    expect(container.querySelector('#personality-result').className).toContain('hidden');
  });

  it('clicking start-personality-test moves to the question screen', () => {
    const { container } = render(<PersonalityModuleShell />);
    fireEvent.click(container.querySelector('#start-personality-test'));
    expect(container.querySelector('#personality-intro').className).toContain('hidden');
    expect(container.querySelector('#personality-question').className).not.toContain('hidden');
    expect(container.querySelector('#personality-question-text').textContent.length).toBeGreaterThan(0);
    expect(container.querySelector('#total-personality-questions').textContent).toBe('60');
  });

  it('next-personality-question is disabled until an option is selected', () => {
    const { container } = render(<PersonalityModuleShell />);
    fireEvent.click(container.querySelector('#start-personality-test'));
    expect(container.querySelector('#next-personality-question').disabled).toBe(true);
  });

  it('selecting an option marks it selected and auto-advances after 500ms', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<PersonalityModuleShell />);
      act(() => { fireEvent.click(container.querySelector('#start-personality-test')); });
      act(() => { selectOption(container, 3); });
      expect(container.querySelector('.personality-option-btn[data-value="3"]').className).toContain('selected');
      expect(container.querySelector('#current-personality-question').textContent).toBe('1');
      act(() => { vi.advanceTimersByTime(500); });
      expect(container.querySelector('#current-personality-question').textContent).toBe('2');
    } finally {
      vi.useRealTimers();
    }
  });

  it('mirrors questions/answers/currentQuestionIndex into window.PersonalityModule', () => {
    window.PersonalityModule = {};
    const { container } = render(<PersonalityModuleShell />);
    fireEvent.click(container.querySelector('#start-personality-test'));
    expect(window.PersonalityModule.questions.length).toBe(60);
    selectOption(container, 4);
    expect(window.PersonalityModule.answers[0]).toBe(4);
  });

  it('prev button restores the previously selected option', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<PersonalityModuleShell />);
      act(() => { fireEvent.click(container.querySelector('#start-personality-test')); });
      act(() => { selectOption(container, 2); });
      act(() => { vi.advanceTimersByTime(500); });
      expect(container.querySelector('#current-personality-question').textContent).toBe('2');
      act(() => { fireEvent.click(container.querySelector('#prev-personality-question')); });
      expect(container.querySelector('#current-personality-question').textContent).toBe('1');
      expect(container.querySelector('.personality-option-btn[data-value="2"]').className).toContain('selected');
    } finally {
      vi.useRealTimers();
    }
  });

  it('reaching and answering the last question shows the complete screen', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<PersonalityModuleShell />);
      act(() => { fireEvent.click(container.querySelector('#start-personality-test')); });
      for (let i = 0; i < 60; i++) {
        act(() => { selectOption(container, 3); });
        act(() => { vi.advanceTimersByTime(500); });
      }
      expect(container.querySelector('#personality-complete').className).not.toContain('hidden');
      expect(container.querySelector('#personality-question').className).toContain('hidden');
    } finally {
      vi.useRealTimers();
    }
  });

  it('clicking 결과 분석 on the complete screen calls window.showPersonalityResult', () => {
    vi.useFakeTimers();
    window.showPersonalityResult = vi.fn();
    try {
      const { container } = render(<PersonalityModuleShell />);
      act(() => { fireEvent.click(container.querySelector('#start-personality-test')); });
      for (let i = 0; i < 60; i++) {
        act(() => { selectOption(container, 3); });
        act(() => { vi.advanceTimersByTime(500); });
      }
      fireEvent.click(container.querySelector('#show-personality-result'));
      expect(window.showPersonalityResult).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('clicking personality-question-back-btn on the first question navigates without confirm', () => {
    window.immediateReturnToDashboardFromPersonality = vi.fn();
    const { container } = render(<PersonalityModuleShell />);
    fireEvent.click(container.querySelector('#start-personality-test'));
    fireEvent.click(container.querySelector('#personality-question-back-btn'));
    expect(window.confirm).not.toHaveBeenCalled();
    expect(window.immediateReturnToDashboardFromPersonality).toHaveBeenCalledTimes(1);
  });

  it('clicking personality-question-back-btn after answering confirms then resets and navigates', () => {
    vi.useFakeTimers();
    window.immediateReturnToDashboardFromPersonality = vi.fn();
    try {
      const { container } = render(<PersonalityModuleShell />);
      act(() => { fireEvent.click(container.querySelector('#start-personality-test')); });
      act(() => { selectOption(container, 1); });
      act(() => { vi.advanceTimersByTime(500); });
      expect(container.querySelector('#current-personality-question').textContent).toBe('2');
      fireEvent.click(container.querySelector('#personality-question-back-btn'));
      expect(window.confirm).toHaveBeenCalledTimes(1);
      expect(window.immediateReturnToDashboardFromPersonality).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('declining the confirm dialog does not navigate away', () => {
    window.confirm = vi.fn(() => false);
    window.immediateReturnToDashboardFromPersonality = vi.fn();
    vi.useFakeTimers();
    try {
      const { container } = render(<PersonalityModuleShell />);
      act(() => { fireEvent.click(container.querySelector('#start-personality-test')); });
      act(() => { selectOption(container, 1); });
      act(() => { vi.advanceTimersByTime(500); });
      fireEvent.click(container.querySelector('#personality-question-back-btn'));
      expect(window.immediateReturnToDashboardFromPersonality).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('registers window.resetPersonalityFlow bridge that resets back to intro', () => {
    const { container } = render(<PersonalityModuleShell />);
    expect(typeof window.resetPersonalityFlow).toBe('function');
    fireEvent.click(container.querySelector('#start-personality-test'));
    expect(container.querySelector('#personality-question').className).not.toContain('hidden');
    act(() => { window.resetPersonalityFlow(); });
    expect(container.querySelector('#personality-intro').className).not.toContain('hidden');
  });
});
