// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TeacherEmotionLevelControl } from '../../src/ui/teacher-emotion-level/TeacherEmotionLevelControl.jsx';
import { emotionsForLevel, nextLevelEmotions } from '../../src/data/emotion-catalog.js';

/*
 * 2026-07-11 재설계 반영:
 * - 내리기/올리기는 미리보기(pending)만 바꾸고 저장 버튼이 onAdjust(delta)를 호출한다.
 * - 감정 목록은 카탈로그(단일 출처)에서 계산해 6개 감정 가족 컨테이너로 표시한다.
 */

afterEach(cleanup);

const btn = (container, label) =>
  [...container.querySelectorAll('button')].find((b) => b.textContent.trim() === label);

describe('TeacherEmotionLevelControl (RTL)', () => {
  it('explains the RULER-informed learning flow without claiming certification', () => {
    const { container } = render(<TeacherEmotionLevelControl level={3} />);
    expect(container.textContent).toContain('RULER의 5가지 감정 기술을 참고해요');
    expect(container.textContent).toContain('알아차리기');
    expect(container.textContent).toContain('이해하기');
    expect(container.textContent).toContain('이름 붙이기');
    expect(container.textContent).toContain('표현하기');
    expect(container.textContent).toContain('마음 돌보기');
    expect(container.textContent).toContain('공식 RULER 교육과정 또는 인증 프로그램은 아닙니다');
    expect(container.textContent).toContain('배운 새 단어는 그 학생의 감정 나침반에만 바로 추가됩니다');
    expect(container.querySelector('.telc-ruler-source')?.getAttribute('href')).toContain('medicine.yale.edu');
  });

  it('renders current level text with catalog emotion count', () => {
    const { container } = render(<TeacherEmotionLevelControl level={3} />);
    expect(container.textContent).toContain('현재 3단계');
    expect(container.textContent).toContain(`감정 ${emotionsForLevel(3).length}개`);
  });

  it('lets the teacher choose level-one preparation before starting the class level', () => {
    const onCurriculumModeChange = vi.fn();
    const { container } = render(
      <TeacherEmotionLevelControl level={1} onCurriculumModeChange={onCurriculumModeChange} />
    );
    expect(container.textContent).toContain('1단계를 어떻게 시작할까요?');
    fireEvent.click(btn(container, '기본 감정 먼저 학습'));
    expect(onCurriculumModeChange).toHaveBeenCalledWith('level-one-preparing');
  });

  it('shows preparation completion and starts level one only on teacher action', () => {
    const onCurriculumModeChange = vi.fn();
    const { container } = render(
      <TeacherEmotionLevelControl
        level={1}
        curriculumMode="level-one-preparing"
        progressSummary={{ completed: 2, names: ['김민준', '이서연'] }}
        onCurriculumModeChange={onCurriculumModeChange}
      />
    );
    expect(container.textContent).toContain('기본 감정 10개를 먼저 배우고 있어요');
    expect(container.textContent).toContain('2명');
    expect(btn(container, '올리기').disabled).toBe(true);
    fireEvent.click(btn(container, '1단계 시작'));
    expect(onCurriculumModeChange).toHaveBeenCalledWith('level-one-active');
  });

  it('renders six emotion family containers with catalog emotions', () => {
    const { container } = render(<TeacherEmotionLevelControl level={1} />);
    const families = container.querySelectorAll('.telc-family');
    expect(families.length).toBe(6);
    expect(container.textContent).toContain('기쁘고 신나는 마음');
    expect(container.textContent).toContain('그 밖의 마음');
    for (const e of emotionsForLevel(1)) {
      expect(container.textContent).toContain(e.name);
    }
  });

  it('내리기 button is disabled when level=1', () => {
    const { container } = render(<TeacherEmotionLevelControl level={1} max={8} />);
    expect(btn(container, '내리기').disabled).toBe(true);
  });

  it('올리기 button is disabled when level=max', () => {
    const { container } = render(<TeacherEmotionLevelControl level={8} max={8} />);
    expect(btn(container, '올리기').disabled).toBe(true);
  });

  it('올리기 previews next level without calling onAdjust until 저장', () => {
    const onAdjust = vi.fn();
    const { container } = render(<TeacherEmotionLevelControl level={2} max={8} onAdjust={onAdjust} />);

    expect(btn(container, '저장')).toBeUndefined();
    fireEvent.click(btn(container, '올리기'));

    expect(onAdjust).not.toHaveBeenCalled();
    expect(container.textContent).toContain('현재 2단계 → 3단계');
    expect(container.textContent).toContain(`감정 ${emotionsForLevel(3).length}개`);
    expect(container.textContent).toContain('아직 저장되지 않았어요');

    fireEvent.click(btn(container, '저장'));
    expect(onAdjust).toHaveBeenCalledWith(1);
  });

  it('저장 passes accumulated delta (내리기 두 번 → -2)', () => {
    const onAdjust = vi.fn();
    const { container } = render(<TeacherEmotionLevelControl level={4} max={8} onAdjust={onAdjust} />);
    fireEvent.click(btn(container, '내리기'));
    fireEvent.click(btn(container, '내리기'));
    fireEvent.click(btn(container, '저장'));
    expect(onAdjust).toHaveBeenCalledWith(-2);
  });

  it('취소 resets the preview back to the saved level', () => {
    const onAdjust = vi.fn();
    const { container } = render(<TeacherEmotionLevelControl level={2} max={8} onAdjust={onAdjust} />);
    fireEvent.click(btn(container, '올리기'));
    fireEvent.click(btn(container, '취소'));
    expect(container.textContent).toContain('현재 2단계 · 감정');
    expect(btn(container, '저장')).toBeUndefined();
    expect(onAdjust).not.toHaveBeenCalled();
  });

  it('preview bounds follow pending level (max에서 올리기 비활성)', () => {
    const { container } = render(<TeacherEmotionLevelControl level={7} max={8} />);
    fireEvent.click(btn(container, '올리기'));
    expect(btn(container, '올리기').disabled).toBe(true);
    expect(btn(container, '내리기').disabled).toBe(false);
  });

  it('does not render showPrompt block when showPrompt=false', () => {
    const { container } = render(<TeacherEmotionLevelControl level={3} showPrompt={false} />);
    expect(container.textContent).not.toContain('새 학기예요');
  });

  it('renders new semester prompt when showPrompt=true', () => {
    const { container } = render(<TeacherEmotionLevelControl level={3} showPrompt={true} />);
    expect(container.textContent).toContain('새 학기예요');
    expect(container.textContent).toContain('한 단계 올리기');
    expect(container.textContent).toContain('이번 학기 그대로');
  });

  it('calls onRaisePrompt when 한 단계 올리기 clicked', () => {
    const onRaisePrompt = vi.fn();
    const { container } = render(<TeacherEmotionLevelControl level={3} showPrompt={true} onRaisePrompt={onRaisePrompt} />);
    fireEvent.click(btn(container, '한 단계 올리기'));
    expect(onRaisePrompt).toHaveBeenCalledTimes(1);
  });

  it('calls onDismissPrompt when 이번 학기 그대로 clicked', () => {
    const onDismissPrompt = vi.fn();
    const { container } = render(<TeacherEmotionLevelControl level={3} showPrompt={true} onDismissPrompt={onDismissPrompt} />);
    fireEvent.click(btn(container, '이번 학기 그대로'));
    expect(onDismissPrompt).toHaveBeenCalledTimes(1);
  });

  it('renders next level emotions hint from catalog (preview 반영)', () => {
    const { container } = render(<TeacherEmotionLevelControl level={2} />);
    expect(container.textContent).toContain('다음 단계에서 새로 배울 감정');
    for (const e of nextLevelEmotions(2)) {
      expect(container.textContent).toContain(e.name);
    }
  });

  it('renders max level message when at MAX_LEVEL', () => {
    const { container } = render(<TeacherEmotionLevelControl level={8} max={8} />);
    expect(container.textContent).toContain('최고 단계');
  });

  it('renders progressSummary when provided', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={3} progressSummary={{ completed: 5, names: ['김민준', '이서연'] }} />
    );
    expect(container.textContent).toContain('5명');
    expect(container.textContent).toContain('김민준');
  });

  it('level prop 변경(저장 후 재렌더) 시 미리보기가 새 값으로 동기화된다', () => {
    const { container, rerender } = render(<TeacherEmotionLevelControl level={2} max={8} />);
    fireEvent.click(btn(container, '올리기'));
    rerender(<TeacherEmotionLevelControl level={3} max={8} />);
    expect(container.textContent).toContain('현재 3단계 · 감정');
    expect(btn(container, '저장')).toBeUndefined();
  });
});

// 1단계 준비 학습 중에만 보이던 완료 현황을 모든 단계로 넓혔다.
// "우리 반이 이 단계를 다 익혔는지" 확인할 방법이 없다는 문의(2026-07-27)에 대한 대응.
describe('단계별 학습 완료 현황', () => {
  const summary = { completed: 2, names: ['권율', '지우'] };

  it('명단이 아직 없으면 완료 인원과 이름만 보여준다(폴백)', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={3} max={8} emotions={[]} next={[]} progressSummary={summary} />
    );
    expect(container.textContent).toContain('3단계 학습 완료');
    expect(container.textContent).toContain('2명');
    expect(container.textContent).toContain('권율, 지우');
  });

  // 교사가 다음 단계를 열기 전에 누구를 챙겨야 하는지 보려면 미완료 명단이 필요하다.
  it('명단이 있으면 미완료 학생을 번호와 이름으로 보여준다', () => {
    const { container } = render(
      <TeacherEmotionLevelControl
        level={2} max={8} emotions={[]} next={[]}
        rosterProgress={{
          level: 2, total: 3, completed: 1,
          completedStudents: [{ number: '1', name: '권율' }],
          pendingCount: 2,
          pendingStudents: [{ number: '2', name: '지우' }, { number: '3', name: '하진' }],
          allDone: false,
        }}
      />
    );
    expect(container.textContent).toContain('1 / 3명');
    expect(container.textContent).toContain('아직 못 마친 학생 2명');
    expect(container.textContent).toContain('2번 지우, 3번 하진');
    // 순차 학습이라는 점을 교사가 알 수 있어야 한다.
    expect(container.textContent).toContain('이전 단계를 마쳐야 다음 단계로 넘어가요');
  });

  it('반 전체가 마치면 다음 단계를 열어도 좋다고 안내한다', () => {
    const { container } = render(
      <TeacherEmotionLevelControl
        level={2} max={8} emotions={[]} next={[]}
        rosterProgress={{
          level: 2, total: 2, completed: 2,
          completedStudents: [{ number: '1', name: '권율' }, { number: '2', name: '지우' }],
          pendingCount: 0, pendingStudents: [], allDone: true,
        }}
      />
    );
    expect(container.textContent).toContain('반 전체가 2단계를 마쳤어요');
    expect(container.querySelector('.telc-progress.is-done')).toBeTruthy();
  });

  it('아직 통과한 학생이 없으면 그렇게 안내한다', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={2} max={8} emotions={[]} next={[]} progressSummary={{ completed: 0, names: [] }} />
    );
    expect(container.textContent).toContain('아직 이 단계를 통과한 학생이 없어요');
  });

  it('요약이 아직 오지 않았으면 영역을 그리지 않는다', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={2} max={8} emotions={[]} next={[]} progressSummary={null} />
    );
    expect(container.querySelector('.telc-progress')).toBeNull();
  });
});

// 5단계처럼 중간 단계에서 시작하는 학급도 커리큘럼을 켤 수 있어야 한다.
// 예전에는 level === 1에서만 시작 UI가 보여서, 그런 학급은 legacy로 남아
// 순차 학습·학생별 잠금 해제가 통째로 안 켜졌다(2026-07-27 지적).
describe('감정 학습 커리큘럼 시작 — 모든 단계', () => {
  it('1단계가 아니어도 시작 선택지가 보인다', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={5} max={8} emotions={[]} next={[]} />
    );
    expect(container.querySelector('.telc-onboarding')).toBeTruthy();
    expect(container.textContent).toContain('5단계를 어떻게 시작할까요?');
    expect(container.textContent).toContain('5단계 감정 먼저 학습');
    expect(container.textContent).toContain('바로 5단계 시작');
  });

  it('중간 단계에서 시작하면 아래 단계는 넘어간다고 안내한다', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={5} max={8} emotions={[]} next={[]} />
    );
    expect(container.textContent).toContain('4단계까지의 감정은 이미 아는 것으로 보고 넘어갑니다');
  });

  it('1단계만 "기본 감정"이라는 표현을 쓴다', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={1} max={8} emotions={[]} next={[]} />
    );
    expect(container.textContent).toContain('기본 감정');
    expect(container.textContent).not.toContain('1단계까지의 감정은 이미');
  });

  it('시작 버튼이 그 단계로 커리큘럼을 켠다', () => {
    const onCurriculumModeChange = vi.fn();
    const { container } = render(
      <TeacherEmotionLevelControl
        level={5} max={8} emotions={[]} next={[]}
        onCurriculumModeChange={onCurriculumModeChange}
      />
    );
    const start = Array.from(container.querySelectorAll('button'))
      .find((b) => b.textContent.includes('바로 5단계 시작'));
    fireEvent.click(start);
    expect(onCurriculumModeChange).toHaveBeenCalledWith('level-one-active');
  });

  it('운영 중이면 그 단계를 운영 중이라고 표시한다', () => {
    const { container } = render(
      <TeacherEmotionLevelControl
        level={6} max={8} emotions={[]} next={[]} curriculumMode="level-one-active"
      />
    );
    expect(container.textContent).toContain('우리 반은 6단계를 운영하고 있어요');
    expect(container.textContent).toContain('6단계 운영 중');
  });
});

// 3단계 학급에 1단계에서 막힌 학생이 섞여 있으면 한 덩어리 명단으로는 못 챙긴다(2026-08-25).
describe('TeacherEmotionLevelControl 단계별 미완료 명단', () => {
  const levelProgress = {
    startLevel: 1,
    currentLevel: 3,
    total: 5,
    doneCount: 1,
    doneStudents: [{ number: '5', name: '서연' }],
    allDone: false,
    levels: [
      { level: 1, pendingCount: 2, pendingStudents: [{ number: '1', name: '권율' }, { number: '2', name: '민서' }] },
      { level: 2, pendingCount: 1, pendingStudents: [{ number: '3', name: '지우' }] },
      { level: 3, pendingCount: 1, pendingStudents: [{ number: '4', name: '하진' }] },
    ],
  };

  it('단계마다 지금 그 단계를 배우고 있는 학생을 나눠 보여준다', () => {
    const { container } = render(
      <TeacherEmotionLevelControl level={3} max={8} emotions={[]} next={[]} levelProgress={levelProgress} />
    );
    const rows = [...container.querySelectorAll('.telc-level-breakdown li')];
    expect(rows).toHaveLength(3);
    expect(rows[0].textContent).toContain('1단계 학습 중');
    expect(rows[0].textContent).toContain('1번 권율, 2번 민서');
    expect(rows[1].textContent).toContain('2단계 학습 중');
    expect(rows[1].textContent).toContain('3번 지우');
    expect(rows[2].textContent).toContain('3단계 학습 중');
    expect(rows[2].textContent).toContain('4번 하진');
    expect(container.textContent).toContain('1 / 5명');
  });

  it('미완료가 없는 단계는 줄을 만들지 않는다', () => {
    const sparse = {
      ...levelProgress,
      levels: [
        { level: 1, pendingCount: 1, pendingStudents: [{ number: '1', name: '권율' }] },
        { level: 2, pendingCount: 0, pendingStudents: [] },
        { level: 3, pendingCount: 0, pendingStudents: [] },
      ],
    };
    const { container } = render(
      <TeacherEmotionLevelControl level={3} max={8} emotions={[]} next={[]} levelProgress={sparse} />
    );
    expect(container.querySelectorAll('.telc-level-breakdown li')).toHaveLength(1);
  });

  it('반 전체가 마치면 명단 대신 다음 단계 안내를 보여준다', () => {
    const { container } = render(
      <TeacherEmotionLevelControl
        level={3} max={8} emotions={[]} next={[]}
        levelProgress={{ ...levelProgress, doneCount: 5, allDone: true, levels: [] }}
      />
    );
    expect(container.textContent).toContain('반 전체가 3단계를 마쳤어요');
    expect(container.querySelector('.telc-level-breakdown')).toBeNull();
  });
});
