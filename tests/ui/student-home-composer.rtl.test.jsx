// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';

const mockComposer = vi.hoisted(() => vi.fn());
vi.mock('../../src/ui/teacher-settings/useStudentHomeComposer.js', () => ({
  useStudentHomeComposer: mockComposer,
}));

import { StudentHomeComposer } from '../../src/ui/teacher-settings/StudentHomeComposer.jsx';

function hookState(overrides = {}) {
  return {
    enabled: true,
    loading: false,
    saving: false,
    error: '',
    config: { links: [], items: [] },
    save: vi.fn().mockResolvedValue({ links: [], items: [] }),
    ...overrides,
  };
}

beforeEach(() => mockComposer.mockReset());
afterEach(cleanup);

describe('StudentHomeComposer', () => {
  function dataTransfer() {
    const values = new Map();
    return {
      effectAllowed: '', dropEffect: '',
      setData: (type, value) => values.set(type, value),
      getData: (type) => values.get(type) || '',
    };
  }

  const teacherRows = (container) => container.querySelectorAll('.shc-zone-teacher .shc-preview-row');
  const questRows = (container) => container.querySelectorAll('.shc-zone-quest .shc-preview-row');
  const moduleCard = (container) => container.querySelector('.shc-library-modules .shc-library-card');

  it('shows app activity cards and adds them to the student preview', () => {
    mockComposer.mockReturnValue(hookState());
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);

    expect(container.textContent).toContain('활동 보관함');
    expect(container.textContent).toContain('학생 첫 화면 미리보기');
    fireEvent.click(moduleCard(container).querySelector('.shc-icon-button'));
    expect(teacherRows(container)).toHaveLength(1);
    expect(moduleCard(container).getAttribute('draggable')).toBe('false');
  });

  it('adds a library activity through drag and drop', () => {
    mockComposer.mockReturnValue(hookState());
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);
    const transfer = dataTransfer();
    const card = moduleCard(container);
    const preview = container.querySelector('.shc-preview');

    fireEvent.dragStart(card, { dataTransfer: transfer });
    fireEvent.dragOver(preview, { dataTransfer: transfer });
    fireEvent.drop(preview, { dataTransfer: transfer });
    expect(teacherRows(container)).toHaveLength(1);
  });

  it('학생 화면과 같은 두 칸(오늘의 미션 / 선생님의 추천 활동)을 보여준다', () => {
    mockComposer.mockReturnValue(hookState());
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);

    expect(container.querySelector('.shc-zone-quest')?.textContent).toContain('오늘의 미션');
    expect(container.querySelector('.shc-zone-teacher')?.textContent).toContain('선생님의 추천 활동');
    // 저장 이력이 없는 학급(quests: null)은 기존과 같이 기본 미션 전체가 올라와 있다.
    expect(questRows(container)).toHaveLength(3);
    expect(container.querySelector('.shc-zone-quest').textContent).toContain('친구들의 고민 살펴보기');
  });

  it('오늘의 미션에서 친구들의 고민 살펴보기를 빼고 다시 넣을 수 있다', () => {
    mockComposer.mockReturnValue(hookState());
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);

    const worryRow = [...questRows(container)].find((row) => row.textContent.includes('친구들의 고민 살펴보기'));
    fireEvent.click(worryRow.querySelector('[title="학생 화면에서 제거"]'));
    expect(questRows(container)).toHaveLength(2);
    expect(container.querySelector('.shc-zone-quest').textContent).not.toContain('친구들의 고민 살펴보기');

    const worryCard = [...container.querySelectorAll('.shc-library-quests .shc-library-card')]
      .find((card) => card.textContent.includes('친구들의 고민 살펴보기'));
    fireEvent.click(worryCard.querySelector('.shc-icon-button'));
    expect(questRows(container)).toHaveLength(3);
  });

  it('미션 카드는 추천 활동 칸에, 활동 카드는 미션 칸에 떨어지지 않는다', () => {
    mockComposer.mockReturnValue(hookState({ config: { links: [], items: [], quests: [] } }));
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);
    const questCard = container.querySelector('.shc-library-quests .shc-library-card');
    const teacherZone = container.querySelector('.shc-zone-teacher');
    const questZone = container.querySelector('.shc-zone-quest');

    const toTeacher = dataTransfer();
    fireEvent.dragStart(questCard, { dataTransfer: toTeacher });
    fireEvent.drop(teacherZone, { dataTransfer: toTeacher });
    expect(teacherRows(container)).toHaveLength(0);

    const toQuest = dataTransfer();
    fireEvent.dragStart(moduleCard(container), { dataTransfer: toQuest });
    fireEvent.drop(questZone, { dataTransfer: toQuest });
    expect(questRows(container)).toHaveLength(0);
  });

  it('미션 카드를 끌어 놓으면 오늘의 미션 칸에 담긴다', () => {
    mockComposer.mockReturnValue(hookState({ config: { links: [], items: [], quests: [] } }));
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);
    const transfer = dataTransfer();
    const questCard = container.querySelector('.shc-library-quests .shc-library-card');

    fireEvent.dragStart(questCard, { dataTransfer: transfer });
    fireEvent.drop(container.querySelector('.shc-zone-quest'), { dataTransfer: transfer });
    expect(questRows(container)).toHaveLength(1);
  });

  it('조건부로 보이는 활동은 교사에게 이유를 알려준다', () => {
    mockComposer.mockReturnValue(hookState());
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);

    const reviewCard = [...container.querySelectorAll('.shc-library-modules .shc-library-card')]
      .find((card) => card.textContent.includes('감정 복습하기'));
    expect(reviewCard).toBeTruthy();
    expect(reviewCard.querySelector('.shc-library-note')?.textContent)
      .toContain('학습을 다 마친 학생에게만 보입니다');
  });

  it('오늘의 미션 구성을 함께 저장한다', async () => {
    const state = hookState({ config: { links: [], items: [], quests: ['worry-friends', 'emotion-today'] } });
    mockComposer.mockReturnValue(state);
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);

    fireEvent.click(container.querySelector('.shc-save'));
    await Promise.resolve();
    expect(state.save).toHaveBeenCalledWith(expect.objectContaining({
      quests: ['worry-friends', 'emotion-today'],
    }));
  });

  it('registers a reusable site and saves the ordered layout', async () => {
    const state = hookState();
    mockComposer.mockReturnValue(state);
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);

    fireEvent.change(container.querySelector('[aria-label="사이트 이름"]'), { target: { value: '어린이과학관' } });
    fireEvent.change(container.querySelector('[aria-label="웹 주소"]'), { target: { value: 'example.com' } });
    fireEvent.click(container.querySelector('[aria-label="과학"]'));
    fireEvent.submit(container.querySelector('.shc-site-form'));
    const siteCard = [...container.querySelectorAll('.shc-library-card')].find((card) => card.textContent.includes('어린이과학관'));
    fireEvent.click(siteCard.querySelector('.shc-icon-button'));
    fireEvent.click(container.querySelector('.shc-save'));

    await Promise.resolve();
    expect(state.save).toHaveBeenCalledWith(expect.objectContaining({
      links: [expect.objectContaining({ title: '어린이과학관', url: 'https://example.com/', icon: 'science' })],
      items: [expect.objectContaining({ type: 'link' })],
    }));
  });

  it('shows the site icon picker with automatic favicon selected by default', () => {
    mockComposer.mockReturnValue(hookState());
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);

    expect(container.querySelectorAll('.shc-site-icon-options button')).toHaveLength(18);
    const automaticButton = container.querySelector('[aria-label="사이트 아이콘 자동"]');
    expect(automaticButton?.getAttribute('aria-pressed')).toBe('true');
    expect(automaticButton?.textContent).toBe('자동');
    expect(container.querySelector('.shc-site-icon-picker small')?.textContent).toContain('검색 서비스에 등록된 해당 사이트의 아이콘');
  });

  it('accepts a small custom image and selects it as the site icon', async () => {
    mockComposer.mockReturnValue(hookState());
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);
    const file = new File(['icon'], 'class-icon.png', { type: 'image/png' });

    fireEvent.change(container.querySelector('[aria-label="사이트 아이콘 이미지 추가"]'), { target: { files: [file] } });

    await waitFor(() => expect(container.querySelector('[aria-label="아이콘 직접 추가"]')?.getAttribute('aria-pressed')).toBe('true'));
    expect(container.querySelector('[aria-label="아이콘 직접 추가"] img')?.getAttribute('src')).toContain('data:image/png;base64,');
  });

  it('supports keyboard-friendly ordering and removal controls', () => {
    mockComposer.mockReturnValue(hookState({
      config: {
        links: [],
        items: [{ type: 'module', moduleId: 'sct' }, { type: 'module', moduleId: 'htp' }],
      },
    }));
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);
    const rows = teacherRows(container);
    fireEvent.click(rows[1].querySelector('[title="위로"]'));
    expect(teacherRows(container)[0].querySelector('strong').textContent).toContain('마음 그림여행');
    fireEvent.click(teacherRows(container)[0].querySelector('[title="학생 화면에서 제거"]'));
    expect(teacherRows(container)).toHaveLength(1);
  });
});
