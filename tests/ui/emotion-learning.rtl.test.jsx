// @vitest-environment jsdom
// 감정 학습하기 — 하루 1단어 미니 레슨 커리큘럼 (2026-07-10 재설계) RTL 테스트.
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, act } from '@testing-library/react';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, doc: vi.fn(), getDoc: vi.fn(), setDoc: vi.fn(),
}));

import { EmotionLearning } from '../../src/ui/emotion-learning/EmotionLearning.jsx';
import { nextLevelEmotions } from '../../src/data/emotion-catalog.js';

afterEach(cleanup);

const STUDENT = { school: 'A초', grade: '5', class: '2', number: '10', name: '김민준' };

function makeIo({ words = {}, saveWord = vi.fn().mockResolvedValue(undefined) } = {}) {
  return {
    loadWords: vi.fn().mockResolvedValue(words),
    saveWord,
    onSaveProgress: vi.fn().mockResolvedValue(undefined),
    onOpenCompass: vi.fn(),
  };
}

async function renderLearning(props = {}, io = makeIo()) {
  const utils = render(<EmotionLearning level={1} student={STUDENT} {...io} {...props} />);
  await act(async () => {}); // loadWords resolve
  return { ...utils, io };
}

// 정답 클릭 헬퍼: 자기 단어 문항('‘단어’ 연습')이면 그 단어가 정답. 복습 문항은
// 정답을 역추적할 수 없으므로 첫 보기를 누른다(복습 오답은 재도전을 만들지 않는다).
function answerBestGuess(container) {
  const title = container.querySelector('.el-title')?.textContent || '';
  const m = title.match(/‘(.+)’ 연습/);
  const options = [...container.querySelectorAll('.el-quiz-option')];
  let target = null;
  if (m) target = options.find((o) => o.textContent === m[1]);
  if (!target) target = options[0];
  fireEvent.click(target);
}

async function completePractice(container, maxSteps = 6) {
  for (let i = 0; i < maxSteps; i++) {
    if (!container.querySelector('.el-quiz-option')) break;
    answerBestGuess(container);
    const nextBtn = [...container.querySelectorAll('button')].find((b) => /다음 문제|결과 보기/.test(b.textContent));
    await act(async () => { fireEvent.click(nextBtn); });
  }
}

describe('EmotionLearning — 오늘의 단어 만나기', () => {
  it('로드 후 오늘의 단어 카드와 진행 점, 연습 시작 버튼을 보여준다', async () => {
    const { container } = await renderLearning();
    expect(container.textContent).toContain('오늘의 감정 단어');
    expect(container.querySelector('.el-card-hero')).toBeTruthy();
    expect(container.querySelectorAll('.el-dot').length).toBe(nextLevelEmotions(1).length);
    expect(container.textContent).toContain('연습 문제 풀기');
  });

  it('이미 배운 단어는 건너뛰고 다음 단어를 보여준다', async () => {
    const pool = nextLevelEmotions(1);
    const words = { [pool[0].name]: '2026-07-01' };
    const { container } = await renderLearning({}, makeIo({ words }));
    expect(container.querySelector('.el-name')?.textContent).toBe(pool[1].name);
    expect(container.querySelectorAll('.el-dot.is-done').length).toBe(1);
  });
});

describe('EmotionLearning — 연습(즉각 피드백)', () => {
  it('연습 시작 시 문항과 보기 3개, 선택하면 피드백이 나온다', async () => {
    const { container } = await renderLearning();
    fireEvent.click([...container.querySelectorAll('button')].find((b) => b.textContent.includes('연습 문제')));

    expect(container.textContent).toContain('이럴 때 드는 마음은?');
    const options = container.querySelectorAll('.el-quiz-option');
    expect(options.length).toBe(3);

    fireEvent.click(options[0]);
    expect(container.querySelector('.el-feedback')).toBeTruthy();
    expect(container.querySelector('.el-quiz-option.is-answer')).toBeTruthy();
  });

  it('모두 정답이면 단어가 저장되고 배움 축하 + 나침반 CTA가 나온다', async () => {
    const io = makeIo();
    const { container } = await renderLearning({}, io);
    const wordName = container.querySelector('.el-name')?.textContent;
    fireEvent.click([...container.querySelectorAll('button')].find((b) => b.textContent.includes('연습 문제')));

    await completePractice(container);

    expect(container.textContent).toContain('배웠어요');
    expect(io.saveWord).toHaveBeenCalledTimes(1);
    expect(io.saveWord.mock.calls[0][0].emotionName).toBe(wordName);

    const cta = [...container.querySelectorAll('button')].find((b) => b.textContent.includes('기록해볼까'));
    fireEvent.click(cta);
    expect(io.onOpenCompass).toHaveBeenCalled();
  });

  it('자기 단어 문항을 틀리면 카드로 돌아가 다시 도전한다(저장 안 됨)', async () => {
    const io = makeIo();
    const { container } = await renderLearning({}, io);
    const wordName = container.querySelector('.el-name')?.textContent;
    fireEvent.click([...container.querySelectorAll('button')].find((b) => b.textContent.includes('연습 문제')));

    for (let i = 0; i < 6; i++) {
      const options = [...container.querySelectorAll('.el-quiz-option')];
      if (options.length === 0) break;
      const wrong = options.find((o) => o.textContent !== wordName) || options[0];
      fireEvent.click(wrong); // 자기 단어 문항에서 오답
      const nextBtn = [...container.querySelectorAll('button')].find((b) => /다음 문제|결과 보기/.test(b.textContent));
      await act(async () => { fireEvent.click(nextBtn); });
    }

    expect(container.querySelector('.el-retry-note')).toBeTruthy();
    expect(io.saveWord).not.toHaveBeenCalled();
  });
});

describe('EmotionLearning — 레벨 완주/사전', () => {
  it('마지막 단어를 배우면 레벨 통과 기록 + 레벨업 축하', async () => {
    const pool = nextLevelEmotions(1);
    const words = {};
    for (const e of pool.slice(0, -1)) words[e.name] = '2026-07-01'; // 마지막 1개만 남김
    const io = makeIo({ words });
    const { container } = await renderLearning({}, io);

    fireEvent.click([...container.querySelectorAll('button')].find((b) => b.textContent.includes('연습 문제')));
    await completePractice(container);

    expect(container.textContent).toContain('모두 배웠어요');
    expect(io.onSaveProgress).toHaveBeenCalledTimes(1);
    expect(io.onSaveProgress.mock.calls[0][0]).toMatchObject({ level: 1, quizTotal: pool.length, quizCorrect: pool.length });
    expect(container.textContent).toContain('나침반');
  });

  it('completedLevel이 있으면 그 다음 레벨 단어를 배운다(자기 주도 전진)', async () => {
    const { container } = await renderLearning({ level: 1, completedLevel: 2 });
    // effectiveLevel = 3 → 레벨 4에서 새로 배우는 단어들
    expect(container.querySelectorAll('.el-dot').length).toBe(nextLevelEmotions(3).length);
  });

  it('최고 레벨(풀 없음)이면 감정 단어 사전(복습)을 보여준다', async () => {
    const { container } = await renderLearning({ level: 8 });
    expect(container.textContent).toContain('감정 단어 사전');
    expect(container.querySelectorAll('.el-card').length).toBeGreaterThan(10);
  });
});
