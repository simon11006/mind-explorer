// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import { RelationshipModuleShell } from '../../src/ui/relationship-module/RelationshipModuleShell.jsx';

const CLASSMATES = [
  { id: 's2', studentNumber: 2, name: '박정환' },
  { id: 's3', studentNumber: 3, name: '손민준' },
  { id: 's5', studentNumber: 5, name: '오민준' },
];

afterEach(() => {
  cleanup();
  delete window.resetRelationshipFlow;
  delete window.relationshipFlowStart;
  delete window.relationshipFlowShowComplete;
  delete window.RelationshipModule;
  delete window.startRelationshipTest;
  delete window.completeRelationshipTest;
  delete window.goBackToDashboard;
  delete window.goBackToMainDashboard;
  delete window.showRelationshipResult;
  delete window.checkClassParticipationStatus;
  window.alert = undefined;
});

beforeEach(() => {
  window.alert = vi.fn();
  // 실제 startRelationshipTest()는 Firestore 조회 후 relationshipFlowStart 브릿지를 호출한다.
  window.startRelationshipTest = vi.fn(() => {
    window.relationshipFlowStart(CLASSMATES);
  });
});

function startFlow(container) {
  fireEvent.click(container.querySelector('#start-relationship-test'));
}

describe('RelationshipModuleShell (RTL)', () => {
  it('renders intro visible and question/complete hidden by default', () => {
    const { container } = render(<RelationshipModuleShell />);
    expect(container.querySelector('#relationship-intro').className).not.toContain('hidden');
    expect(container.querySelector('#relationship-question').className).toContain('hidden');
    expect(container.querySelector('#relationship-complete').className).toContain('hidden');
  });

  it('clicking start calls window.startRelationshipTest and moves to the question screen', () => {
    const { container } = render(<RelationshipModuleShell />);
    startFlow(container);
    expect(window.startRelationshipTest).toHaveBeenCalledTimes(1);
    expect(container.querySelector('#relationship-intro').className).toContain('hidden');
    expect(container.querySelector('#relationship-question').className).not.toContain('hidden');
    expect(container.querySelectorAll('.friend-card').length).toBe(3);
  });

  it('clicking next without a selection shows an alert and does not advance', () => {
    const { container } = render(<RelationshipModuleShell />);
    startFlow(container);
    fireEvent.click(container.querySelector('.relationship-navigation-inline .btn:not(.btn-secondary)'));
    expect(window.alert).toHaveBeenCalledWith('선택지를 하나 이상 선택해주세요.');
    expect(container.querySelector('#relationship-question-title').textContent).toContain('공부할 때 도움이 되는 친구');
  });

  it('selecting a friend and clicking next advances to the second question', () => {
    const { container } = render(<RelationshipModuleShell />);
    startFlow(container);
    fireEvent.click(container.querySelector('.friend-card[data-friend-id="s2"]'));
    expect(container.querySelector('.friend-card[data-friend-id="s2"]').className).toContain('selected');
    fireEvent.click(container.querySelector('.relationship-navigation-inline .btn:not(.btn-secondary)'));
    expect(container.querySelector('#relationship-question-title').textContent).toContain('재미있게 놀 수 있는 친구');
  });

  it('selecting "none" clears other selections and is mutually exclusive', () => {
    const { container } = render(<RelationshipModuleShell />);
    startFlow(container);
    fireEvent.click(container.querySelector('.friend-card[data-friend-id="s2"]'));
    fireEvent.click(container.querySelector('.none-option-btn'));
    expect(container.querySelector('.friend-card[data-friend-id="s2"]').className).not.toContain('selected');
    expect(container.querySelector('.none-option-btn').className).toContain('selected');
  });

  it('blocks selecting more than maxSelections friends', () => {
    const { container } = render(<RelationshipModuleShell />);
    startFlow(container);
    // study question maxSelections = 2
    fireEvent.click(container.querySelector('.friend-card[data-friend-id="s2"]'));
    fireEvent.click(container.querySelector('.friend-card[data-friend-id="s3"]'));
    fireEvent.click(container.querySelector('.friend-card[data-friend-id="s5"]'));
    expect(window.alert).toHaveBeenCalledWith('최대 2명까지만 선택할 수 있습니다.');
    expect(container.querySelector('.friend-card[data-friend-id="s5"]').className).not.toContain('selected');
  });

  it('prev button goes back to the previous question, preserving selection', () => {
    const { container } = render(<RelationshipModuleShell />);
    startFlow(container);
    fireEvent.click(container.querySelector('.friend-card[data-friend-id="s2"]'));
    fireEvent.click(container.querySelector('.relationship-navigation-inline .btn:not(.btn-secondary)'));
    expect(container.querySelector('#relationship-question-title').textContent).toContain('재미있게');
    fireEvent.click(container.querySelector('.relationship-navigation-inline .btn-secondary:not([style*="6c757d"])'));
    expect(container.querySelector('#relationship-question-title').textContent).toContain('공부할 때 도움이 되는 친구');
    expect(container.querySelector('.friend-card[data-friend-id="s2"]').className).toContain('selected');
  });

  it('the avoid question requires a reason for each selected friend before advancing', () => {
    const { container } = render(<RelationshipModuleShell />);
    startFlow(container);
    // fast-forward through study/play/support/leader/trust by selecting "none" each time
    for (let i = 0; i < 5; i++) {
      fireEvent.click(container.querySelector('.none-option-btn'));
      fireEvent.click(container.querySelector('.relationship-navigation-inline .btn:not(.btn-secondary)'));
    }
    expect(container.querySelector('#relationship-question-title').textContent).toContain('같이 놀고 싶지 않은 친구');
    fireEvent.click(container.querySelector('.friend-card[data-friend-id="s2"]'));
    fireEvent.click(container.querySelector('.relationship-navigation-inline .btn:not(.btn-secondary)'));
    expect(window.alert).toHaveBeenCalledWith('박정환 친구에 대한 이유를 입력해주세요.');

    const textarea = container.querySelector('.avoid-reason-input[data-friend-id="s2"]');
    expect(textarea).toBeTruthy();
    fireEvent.change(textarea, { target: { value: '자주 다퉈요' } });

    window.completeRelationshipTest = vi.fn();
    fireEvent.click(container.querySelector('.relationship-navigation-inline .btn:not(.btn-secondary)'));
    expect(window.completeRelationshipTest).toHaveBeenCalledTimes(1);
  });

  // 2026-09-03 사고: 마지막 [다음]이 곧 제출인데 AI 분석을 기다리는 동안 잠기지 않아,
  // 학생이 반응 없는 버튼을 계속 눌러 같은 답이 학생당 최대 21건까지 저장됐다.
  describe('제출 중복 방지', () => {
    // study~trust 5문항을 "없음"으로 넘기고 avoid까지 채워 마지막 문항에 선다.
    function walkToLastQuestion(container) {
      startFlow(container);
      for (let i = 0; i < 5; i++) {
        fireEvent.click(container.querySelector('.none-option-btn'));
        fireEvent.click(container.querySelector('.relationship-navigation-inline .btn:not(.btn-secondary)'));
      }
      fireEvent.click(container.querySelector('.none-option-btn'));
    }
    const nextBtn = (container) => container.querySelector('.relationship-navigation-inline .btn:not(.btn-secondary)');

    it('제출이 끝나기 전에 여러 번 눌러도 한 번만 제출한다', async () => {
      let resolveSubmit;
      window.completeRelationshipTest = vi.fn(() => new Promise((resolve) => { resolveSubmit = resolve; }));

      const { container } = render(<RelationshipModuleShell />);
      walkToLastQuestion(container);

      fireEvent.click(nextBtn(container));
      fireEvent.click(nextBtn(container));
      fireEvent.click(nextBtn(container));

      expect(window.completeRelationshipTest).toHaveBeenCalledTimes(1);
      await act(async () => { resolveSubmit(); });
    });

    it('제출 중에는 버튼이 잠기고 "분석 중" 표시가 된다', async () => {
      let resolveSubmit;
      window.completeRelationshipTest = vi.fn(() => new Promise((resolve) => { resolveSubmit = resolve; }));

      const { container } = render(<RelationshipModuleShell />);
      walkToLastQuestion(container);

      expect(nextBtn(container).disabled).toBe(false);
      fireEvent.click(nextBtn(container));
      expect(nextBtn(container).disabled).toBe(true);
      expect(nextBtn(container).textContent).toContain('분석 중');

      await act(async () => { resolveSubmit(); });
    });

    it('제출이 실패하면 다시 누를 수 있게 잠금을 푼다', async () => {
      window.completeRelationshipTest = vi.fn(() => Promise.reject(new Error('네트워크 오류')));
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const { container } = render(<RelationshipModuleShell />);
      walkToLastQuestion(container);

      await act(async () => { fireEvent.click(nextBtn(container)); });

      expect(nextBtn(container).disabled).toBe(false);
      await act(async () => { fireEvent.click(nextBtn(container)); });
      expect(window.completeRelationshipTest).toHaveBeenCalledTimes(2);
      errorSpy.mockRestore();
    });
  });

  it('mirrors answers into window.RelationshipModule', () => {
    window.RelationshipModule = {};
    const { container } = render(<RelationshipModuleShell />);
    startFlow(container);
    fireEvent.click(container.querySelector('.friend-card[data-friend-id="s3"]'));
    expect(window.RelationshipModule.answers.study).toEqual(['s3']);
  });

  it('back-to-dashboard button calls window.goBackToDashboard', () => {
    window.goBackToDashboard = vi.fn();
    const { container } = render(<RelationshipModuleShell />);
    startFlow(container);
    const backBtn = Array.from(container.querySelectorAll('.relationship-navigation-inline button')).find((b) => b.textContent.includes('첫 화면으로'));
    fireEvent.click(backBtn);
    expect(window.goBackToDashboard).toHaveBeenCalledTimes(1);
  });

  it('shows the "all completed" complete screen and wires showRelationshipResult', async () => {
    window.checkClassParticipationStatus = vi.fn(async () => ({ totalStudents: 3, completedCount: 3, percentage: 100, allCompleted: true }));
    window.showRelationshipResult = vi.fn();
    const { container } = render(<RelationshipModuleShell />);
    await act(async () => { window.relationshipFlowShowComplete(); });
    await act(async () => { await Promise.resolve(); });
    expect(container.querySelector('#relationship-complete').className).not.toContain('hidden');
    const resultBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent.includes('결과 분석 보기'));
    fireEvent.click(resultBtn);
    expect(window.showRelationshipResult).toHaveBeenCalledTimes(1);
  });

  it('shows the "waiting for classmates" complete screen when not all completed', async () => {
    window.checkClassParticipationStatus = vi.fn(async () => ({ totalStudents: 10, completedCount: 4, percentage: 40, allCompleted: false }));
    const { container } = render(<RelationshipModuleShell />);
    await act(async () => { window.relationshipFlowShowComplete(); });
    await act(async () => { await Promise.resolve(); });
    expect(container.textContent).toContain('40%');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
  });

  it('registers window.resetRelationshipFlow bridge that resets back to intro', () => {
    const { container } = render(<RelationshipModuleShell />);
    startFlow(container);
    expect(container.querySelector('#relationship-question').className).not.toContain('hidden');
    act(() => { window.resetRelationshipFlow(); });
    expect(container.querySelector('#relationship-intro').className).not.toContain('hidden');
  });
});
