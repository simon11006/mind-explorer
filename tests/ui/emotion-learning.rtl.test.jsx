// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, doc: vi.fn(), getDoc: vi.fn(), setDoc: vi.fn(),
}));

import { EmotionLearning } from '../../src/ui/emotion-learning/EmotionLearning.jsx';
import { emotionsAtLevel, nextLevelEmotions, MAX_LEVEL } from '../../src/data/emotion-catalog.js';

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
  await act(async () => {});
  return { ...utils, io };
}

function buttonByText(container, text) {
  return [...container.querySelectorAll('button')].find((button) => button.textContent.includes(text));
}

async function completeMission(container, emotionName) {
  fireEvent.click(buttonByText(container, '단서 찾으러 가기'));
  fireEvent.click(container.querySelector('.el-quiz-option'));
  fireEvent.click(buttonByText(container, '마음 이름 찾기'));
  fireEvent.click([...container.querySelectorAll('.el-label-option')]
    .find((button) => button.textContent.includes(emotionName)));
  fireEvent.click(buttonByText(container, '어떻게 말할지 골라보기'));
  fireEvent.click(container.querySelector('.el-quiz-option'));
  await act(async () => { fireEvent.click(buttonByText(container, '미션 완료하기')); });
}

describe('EmotionLearning 마음 탐정 미션', () => {
  it('감정 상황 삽화와 네 단계 진행 과정을 보여준다', async () => {
    const { container } = await renderLearning();
    expect(container.textContent).toContain('오늘의 마음 탐정 미션');
    expect(container.querySelector('.el-scene-illustration')).toBeTruthy();
    expect(container.querySelector('.el-scene-illustration').getAttribute('aria-label')).toContain('상황 그림');
    expect(container.querySelectorAll('.el-mission-progress li')).toHaveLength(4);
    expect(container.querySelectorAll('.el-story-lines p')).toHaveLength(3);
    expect(container.textContent).toContain('단서 찾으러 가기');
  });

  it('준비 학습은 1단계 기본 감정부터 시작하고 실제 1단계 완료로 기록한다', async () => {
    const pool = emotionsAtLevel(1);
    const words = Object.fromEntries(pool.slice(0, -1).map((emotion) => [emotion.name, '2026-07-01']));
    const io = makeIo({ words });
    const access = new Number(1);
    access.curriculumMode = 'level-one-preparing';
    const { container } = await renderLearning({ level: access }, io);
    expect(container.textContent).toContain(`단어 ${pool.length}개 중 ${pool.length}번째`);
    await completeMission(container, pool[pool.length - 1].name);
    expect(io.onSaveProgress).toHaveBeenCalledWith(expect.objectContaining({ level: 1 }));
    // 2026-07-27: 다 배우면 교사를 기다리지 않고 곧바로 나침반을 쓸 수 있다고 안내한다.
    expect(container.textContent).toContain('이제 감정 나침반에서 이 단어들을 고를 수 있어요');
    expect(container.textContent).not.toContain('선생님이 학급의 1단계를 시작하면');
  });

  // 순차 학습(2026-07-27): 교사가 연 단계를 넘어서 앞서 나가지 않고,
  // 이전 단계를 못 끝낸 학생은 그 단계부터 다시 이어서 배운다.
  it('열린 단계를 모두 배우면 더 배울 단어가 없어 복습 화면이 된다', async () => {
    const access = new Number(1);
    access.curriculumMode = 'level-one-active';
    const { container } = await renderLearning({ level: access, completedLevel: 1 });
    expect(container.textContent).not.toContain('단어 1개 중');
    expect(container.querySelector('.el-quiz-option')).toBeNull();
  });

  it('교사가 2단계를 열어도 1단계를 못 끝낸 학생은 1단계부터 배운다', async () => {
    const level1 = emotionsAtLevel(1);
    const access = new Number(2);
    access.curriculumMode = 'level-one-active';
    const { container } = await renderLearning({ level: access, completedLevel: 0 }, makeIo({ words: {} }));
    // 2단계 단어가 아니라 1단계 단어 수만큼 남아 있어야 한다.
    expect(container.textContent).toContain(`단어 ${level1.length}개 중 1번째`);
  });

  it('1단계를 끝낸 학생은 교사가 연 2단계를 이어서 배운다', async () => {
    const level2 = emotionsAtLevel(2);
    const access = new Number(2);
    access.curriculumMode = 'level-one-active';
    const { container } = await renderLearning({ level: access, completedLevel: 1 }, makeIo({ words: {} }));
    expect(container.textContent).toContain(`단어 ${level2.length}개 중 1번째`);
  });

  it('단서와 감정 이름 단계까지 사건 그림과 짧은 이야기를 유지한다', async () => {
    const { container } = await renderLearning();
    fireEvent.click(buttonByText(container, '단서 찾으러 가기'));
    expect(container.querySelector('.el-story-scene.is-compact .el-scene-illustration')).toBeTruthy();
    expect(container.querySelectorAll('.el-story-scene.is-compact .el-story-lines p')).toHaveLength(3);
    expect(container.textContent).toContain('그림에서 하진이의 마음 단서를 찾아보세요.');

    fireEvent.click(container.querySelector('.el-quiz-option'));
    fireEvent.click(buttonByText(container, '마음 이름 찾기'));
    expect(container.querySelector('.el-story-scene.is-compact .el-scene-illustration')).toBeTruthy();
    expect(container.textContent).toContain('사건 다시 보기');
  });

  it('이미 배운 단어를 건너뛰고 다음 감정의 상황 그림을 보여준다', async () => {
    const pool = emotionsAtLevel(1);
    const { container } = await renderLearning({}, makeIo({ words: { [pool[0].name]: '2026-07-01' } }));
    const illustration = container.querySelector('.el-scene-illustration');
    expect(illustration).toBeTruthy();
    expect(illustration.getAttribute('aria-label')).toContain(pool[1].name === '외로워' ? '벤치에 혼자 앉아' : '상황');
  });

  it('다른 단서를 골라도 꾸짖지 않고 설명한 뒤 계속 진행한다', async () => {
    const { container } = await renderLearning();
    fireEvent.click(buttonByText(container, '단서 찾으러 가기'));
    const options = [...container.querySelectorAll('.el-quiz-option')];
    fireEvent.click(options[options.length - 1]);
    expect(container.textContent).toMatch(/좋은 단서를 찾았어요|그럴 수도 있어요/);
    expect(container.textContent).toContain('마음 이름 찾기');
  });

  it('감정 이름과 안전한 표현 방법을 연습하면 단어를 저장한다', async () => {
    const io = makeIo();
    const pool = emotionsAtLevel(1);
    const { container } = await renderLearning({}, io);
    await completeMission(container, pool[0].name);

    expect(container.textContent).toContain('마음 탐정 미션 성공');
    expect(container.textContent).toContain('오늘 찾은 마음');
    expect(io.saveWord).toHaveBeenCalledWith(expect.objectContaining({ emotionName: pool[0].name }));
    fireEvent.click(buttonByText(container, '감정 나침반에서 써보기'));
    expect(io.onOpenCompass).toHaveBeenCalled();
  });

  it('학습 단어 저장에 실패하면 나침반에서 쓸 수 있다고 안내하지 않는다', async () => {
    const io = makeIo({ saveWord: vi.fn().mockRejectedValue(new Error('save failed')) });
    const pool = emotionsAtLevel(1);
    const { container } = await renderLearning({}, io);
    await completeMission(container, pool[0].name);

    expect(container.textContent).not.toContain('내 감정 나침반에 추가됐어요');
    expect(buttonByText(container, '감정 나침반에서 써보기')).toBeUndefined();
  });

  it('마지막 감정을 배우면 레벨 통과 기록을 저장한다', async () => {
    const pool = emotionsAtLevel(1);
    const words = Object.fromEntries(pool.slice(0, -1).map((emotion) => [emotion.name, '2026-07-01']));
    const io = makeIo({ words });
    const { container } = await renderLearning({}, io);
    await completeMission(container, pool[pool.length - 1].name);

    expect(container.textContent).toContain('모두 배웠어요');
    expect(io.onSaveProgress).toHaveBeenCalledWith(expect.objectContaining({
      level: 1, quizTotal: pool.length, quizCorrect: pool.length,
    }));
  });

  it('완료 단계가 있으면 다음 단계로 가고 최고 단계에서는 감정 사전을 보여준다', async () => {
    // 2026-08-26: legacy 분기 제거 — 학생은 교사가 연 단계(baseLevel)를 넘어서지 않는다.
    // 3단계까지 열린 학급에서 2단계를 마친 학생은 3단계를 이어서 배운다.
    const next = await renderLearning({ level: 3, completedLevel: 2 });
    expect(next.container.textContent).toContain('오늘의 마음 탐정 미션');
    cleanup();
    // 최고 단계를 통과해 더 배울 단어가 없을 때만 감정 사전으로 넘어간다.
    const maxed = await renderLearning({ level: 8, completedLevel: 8 });
    expect(maxed.container.textContent).toContain('감정 단어 사전');
    expect(maxed.container.querySelectorAll('.el-card').length).toBeGreaterThan(10);
  });
});

// 8단계 전체와 '시작 단계' 규칙(2026-07-27 확인).
describe('EmotionLearning 단계 진행', () => {
  const access = (level, startLevel) => {
    const a = new Number(level);
    a.curriculumMode = 'level-one-active';
    if (startLevel) a.startLevel = startLevel;
    return a;
  };

  it('교사가 4단계부터 시작하면 1~3단계를 건너뛰고 4단계를 배운다', async () => {
    const level4 = emotionsAtLevel(4);
    const { container } = await renderLearning(
      { level: access(4, 4), completedLevel: 0 },
      makeIo({ words: {} }),
    );
    expect(container.textContent).toContain(`단어 ${level4.length}개 중 1번째`);
  });

  it('4단계로 시작한 학급에서 4단계를 마치면 5단계로 넘어간다', async () => {
    const level5 = emotionsAtLevel(5);
    const { container } = await renderLearning(
      { level: access(5, 4), completedLevel: 4 },
      makeIo({ words: {} }),
    );
    expect(container.textContent).toContain(`단어 ${level5.length}개 중 1번째`);
  });

  it('시작 단계 이후에는 순차 규칙이 그대로 적용된다(4단계 미완료면 6단계를 열어도 4단계)', async () => {
    const level4 = emotionsAtLevel(4);
    const { container } = await renderLearning(
      { level: access(6, 4), completedLevel: 0 },
      makeIo({ words: {} }),
    );
    expect(container.textContent).toContain(`단어 ${level4.length}개 중 1번째`);
  });

  it('1단계부터 8단계까지 각 단계의 단어를 순서대로 배운다', async () => {
    for (let lv = 1; lv <= MAX_LEVEL; lv += 1) {
      cleanup();
      const pool = emotionsAtLevel(lv);
      const { container } = await renderLearning(
        { level: access(lv, 1), completedLevel: lv - 1 },
        makeIo({ words: {} }),
      );
      expect(container.textContent, `${lv}단계 단어가 안 나옴`).toContain(`단어 ${pool.length}개 중 1번째`);
    }
  });
});
