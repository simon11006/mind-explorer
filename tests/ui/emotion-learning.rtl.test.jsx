// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { EmotionLearning } from '../../src/ui/emotion-learning/EmotionLearning.jsx';

afterEach(cleanup);

const STUDENT = { school: 'A초', grade: '5', class: '2', number: '10', name: '김민준' };

describe('EmotionLearning (RTL)', () => {
  it('renders browse view by default with 새로 배우는 감정 title', () => {
    const { container } = render(<EmotionLearning level={1} />);
    expect(container.textContent).toContain('새로 배우는 감정');
    expect(container.querySelector('.el-root')).toBeTruthy();
  });

  it('renders emotion cards in browse view', () => {
    const { container } = render(<EmotionLearning level={1} />);
    const cards = container.querySelectorAll('.el-card');
    expect(cards.length).toBeGreaterThan(0);
  });

  it('renders 퀴즈 풀기 button', () => {
    const { container } = render(<EmotionLearning level={1} />);
    const quizBtn = container.querySelector('.el-quiz-btn');
    expect(quizBtn).toBeTruthy();
    expect(quizBtn.textContent).toBe('퀴즈 풀기');
  });

  it('shows 이 단계를 다 배웠어요 badge when alreadyDone', () => {
    const { container } = render(<EmotionLearning level={1} completedLevel={2} />);
    expect(container.textContent).toContain('이 단계를 다 배웠어요');
  });

  it('clicking 퀴즈 풀기 switches to quiz view', () => {
    const { container } = render(<EmotionLearning level={1} />);
    const quizBtn = container.querySelector('.el-quiz-btn');
    fireEvent.click(quizBtn);
    expect(container.textContent).toContain('확인 퀴즈');
    expect(container.textContent).toContain('이럴 때 드는 마음은?');
  });

  it('quiz view shows question count e.g. 1 / 5', () => {
    const { container } = render(<EmotionLearning level={1} />);
    const quizBtn = container.querySelector('.el-quiz-btn');
    fireEvent.click(quizBtn);
    const subtitle = container.querySelector('.el-subtitle');
    expect(subtitle.textContent).toMatch(/1\s*\/\s*\d+/);
  });

  it('quiz view renders answer option buttons', () => {
    const { container } = render(<EmotionLearning level={1} />);
    fireEvent.click(container.querySelector('.el-quiz-btn'));
    const options = container.querySelectorAll('.el-quiz-option');
    expect(options.length).toBeGreaterThan(0);
  });

  it('renders 감정 복습 title at max level (review mode)', () => {
    const { container } = render(<EmotionLearning level={8} />);
    expect(container.textContent).toContain('감정 복습');
  });

  it('shows 카드 다시 보기 button after quiz completion (result view)', () => {
    const { container } = render(<EmotionLearning level={1} />);
    fireEvent.click(container.querySelector('.el-quiz-btn'));
    const options = container.querySelectorAll('.el-quiz-option');
    const numQuestions = Number(container.querySelector('.el-subtitle').textContent.split('/')[1].trim());
    for (let i = 0; i < numQuestions; i++) {
      fireEvent.click(container.querySelectorAll('.el-quiz-option')[0]);
    }
    expect(container.textContent).toMatch(/다 배웠어요|조금만 더/);
    const backBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('카드 다시 보기'));
    expect(backBtn).toBeTruthy();
  });

  it('카드 다시 보기 returns to browse view', () => {
    const { container } = render(<EmotionLearning level={1} />);
    fireEvent.click(container.querySelector('.el-quiz-btn'));
    const numQuestions = Number(container.querySelector('.el-subtitle').textContent.split('/')[1].trim());
    for (let i = 0; i < numQuestions; i++) {
      fireEvent.click(container.querySelectorAll('.el-quiz-option')[0]);
    }
    const backBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('카드 다시 보기'));
    fireEvent.click(backBtn);
    expect(container.querySelector('.el-card')).toBeTruthy();
    expect(container.textContent).toContain('퀴즈 풀기');
  });
});
