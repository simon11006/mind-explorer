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

  it('shows app activity cards and adds them to the student preview', () => {
    mockComposer.mockReturnValue(hookState());
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);

    expect(container.textContent).toContain('활동 보관함');
    expect(container.textContent).toContain('학생 화면');
    const firstAdd = container.querySelector('.shc-library-card .shc-icon-button');
    fireEvent.click(firstAdd);
    expect(container.querySelectorAll('.shc-preview-row')).toHaveLength(1);
    expect(container.querySelector('.shc-library-card').getAttribute('draggable')).toBe('false');
  });

  it('adds a library activity through drag and drop', () => {
    mockComposer.mockReturnValue(hookState());
    const { container } = render(<StudentHomeComposer classInfo={{ school: '한국초', grade: 4, class: 1 }} />);
    const transfer = dataTransfer();
    const card = container.querySelector('.shc-library-card');
    const preview = container.querySelector('.shc-preview');

    fireEvent.dragStart(card, { dataTransfer: transfer });
    fireEvent.dragOver(preview, { dataTransfer: transfer });
    fireEvent.drop(preview, { dataTransfer: transfer });
    expect(container.querySelectorAll('.shc-preview-row')).toHaveLength(1);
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
    expect(state.save).toHaveBeenCalledWith({
      links: [expect.objectContaining({ title: '어린이과학관', url: 'https://example.com/', icon: 'science' })],
      items: [expect.objectContaining({ type: 'link' })],
    });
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
    const rows = container.querySelectorAll('.shc-preview-row');
    fireEvent.click(rows[1].querySelector('[title="위로"]'));
    expect(container.querySelector('.shc-preview-row strong').textContent).toContain('마음 그림여행');
    fireEvent.click(container.querySelector('.shc-preview-row [title="학생 화면에서 제거"]'));
    expect(container.querySelectorAll('.shc-preview-row')).toHaveLength(1);
  });
});
