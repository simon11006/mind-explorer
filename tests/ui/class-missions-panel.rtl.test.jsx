// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent } from '@testing-library/react';

const mockHook = vi.hoisted(() => vi.fn());
vi.mock('../../src/ui/teacher-today/useClassMissions.js', () => ({
  useClassMissions: mockHook,
}));

import { ClassMissionsPanel } from '../../src/ui/teacher-today/ClassMissionsPanel.jsx';

const CLASS_INFO = { school: '한국초', grade: '4', class: '1' };

function hookState(overrides = {}) {
  return {
    loading: false,
    error: '',
    missions: [],
    enabled: true,
    refetch: vi.fn(),
    create: vi.fn().mockResolvedValue(undefined),
    remove: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

afterEach(cleanup);
beforeEach(() => {
  mockHook.mockReset();
});

describe('ClassMissionsPanel (RTL)', () => {
  it('학급 정보가 없으면 안내문을 보여준다', () => {
    mockHook.mockReturnValue(hookState({ enabled: false }));
    const { container } = render(<ClassMissionsPanel classInfo={{}} />);
    expect(container.textContent).toContain('학급 정보');
    expect(container.querySelector('.cm-form')).toBeNull();
  });

  it('미션 등록 폼(활동/마감일/한마디)을 렌더한다', () => {
    mockHook.mockReturnValue(hookState());
    const { container } = render(<ClassMissionsPanel classInfo={CLASS_INFO} />);

    expect(container.querySelector('.cm-form')).toBeTruthy();
    const select = container.querySelector('select');
    expect(select).toBeTruthy();
    expect(select.querySelectorAll('option').length).toBeGreaterThan(5);
    expect(container.querySelector('input[type="date"]')).toBeTruthy();
    expect(container.textContent).toContain('학생 화면에 보내기');
  });

  it('등록된 미션 목록과 삭제 버튼을 렌더한다', () => {
    mockHook.mockReturnValue(hookState({
      missions: [
        { id: 'm1', testId: 'sct', message: '해보자', startDate: '2026-07-10', dueDate: '2099-07-12' },
        { id: 'm2', testId: 'htp', message: '', startDate: '2026-07-01', dueDate: '2026-07-02' },
      ],
    }));
    const { container } = render(<ClassMissionsPanel classInfo={CLASS_INFO} />);

    expect(container.textContent).toContain('생각 탐험수첩');
    expect(container.textContent).toContain('마음 그림여행');
    expect(container.textContent).toContain('해보자');
    // 마감 지난 미션은 흐리게 + 기간 종료 표시
    expect(container.querySelectorAll('.cm-item.is-expired').length).toBe(1);
    expect(container.textContent).toContain('기간 종료');
    expect(container.querySelectorAll('.cm-item-delete').length).toBe(2);
  });

  it('삭제 버튼이 confirm 후 remove를 호출한다', () => {
    const state = hookState({
      missions: [{ id: 'm1', testId: 'sct', message: '', startDate: '2026-07-10', dueDate: '2099-07-12' }],
    });
    mockHook.mockReturnValue(state);
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { container } = render(<ClassMissionsPanel classInfo={CLASS_INFO} />);

    fireEvent.click(container.querySelector('.cm-item-delete'));
    expect(state.remove).toHaveBeenCalledWith('m1');
    confirmSpy.mockRestore();
  });

  it('폼 제출 시 create가 호출된다', async () => {
    const state = hookState();
    mockHook.mockReturnValue(state);
    const { container } = render(<ClassMissionsPanel classInfo={CLASS_INFO} />);

    fireEvent.change(container.querySelector('select'), { target: { value: 'htp' } });
    fireEvent.change(container.querySelector('input[type="text"]'), { target: { value: '  꼭 해보기  ' } });
    fireEvent.change(container.querySelector('input[type="date"]'), { target: { value: '2099-12-31' } });
    fireEvent.submit(container.querySelector('.cm-form'));

    await Promise.resolve();
    expect(state.create).toHaveBeenCalledWith({
      type: 'test', testId: 'htp', title: '', url: '', message: '꼭 해보기', dueDate: '2099-12-31',
    });
  });

  it('추천 사이트 이름과 URL을 등록한다', async () => {
    const state = hookState();
    mockHook.mockReturnValue(state);
    const { container } = render(<ClassMissionsPanel classInfo={CLASS_INFO} />);

    fireEvent.click([...container.querySelectorAll('.cm-type-switch button')].find((button) => button.textContent.includes('사이트')));
    const textInputs = container.querySelectorAll('input[type="text"]');
    fireEvent.change(textInputs[0], { target: { value: '어린이과학관' } });
    fireEvent.change(container.querySelector('input[type="url"]'), { target: { value: 'example.com' } });
    fireEvent.change(container.querySelector('input[type="date"]'), { target: { value: '2099-12-31' } });
    fireEvent.submit(container.querySelector('.cm-form'));

    await Promise.resolve();
    expect(state.create).toHaveBeenCalledWith(expect.objectContaining({
      type: 'link', testId: '', title: '어린이과학관', url: 'https://example.com/',
    }));
  });

  it('과거 마감일이면 create를 호출하지 않고 오류를 보여준다', async () => {
    const state = hookState();
    mockHook.mockReturnValue(state);
    const { container } = render(<ClassMissionsPanel classInfo={CLASS_INFO} />);

    fireEvent.change(container.querySelector('input[type="date"]'), { target: { value: '2020-01-01' } });
    fireEvent.submit(container.querySelector('.cm-form'));

    await Promise.resolve();
    expect(state.create).not.toHaveBeenCalled();
    expect(container.textContent).toContain('마감일은 오늘 이후');
  });
});
