// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import { DemoBar } from '../../src/ui/demo/DemoBar.jsx';
import { DemoGuide } from '../../src/ui/demo/DemoGuide.jsx';
import { DemoRoot } from '../../src/ui/demo/DemoRoot.jsx';
import { LoginScreen } from '../../src/ui/login/LoginScreen.jsx';

afterEach(cleanup);

describe('로그인 화면의 체험 입구', () => {
  it('선생님/학생 체험 버튼이 있고, 누르면 해당 역할로 체험을 시작한다', () => {
    const onStartDemo = vi.fn();
    const { container } = render(<LoginScreen onStartDemo={onStartDemo} />);
    expect(container.textContent).toContain('로그인 없이 둘러보기');
    fireEvent.click(container.querySelector('[data-demo-role="teacher"]'));
    fireEvent.click(container.querySelector('[data-demo-role="student"]'));
    expect(onStartDemo.mock.calls).toEqual([['teacher'], ['student']]);
  });

  it('실제 로그인 폼은 그대로 있다', () => {
    const { container } = render(<LoginScreen onStartDemo={() => {}} />);
    expect(container.querySelector('#student-login-form')).toBeTruthy();
    expect(container.querySelector('#teacher-login-form')).toBeTruthy();
  });
});

describe('체험 표시줄', () => {
  it('역할에 맞는 전환 버튼을 보여준다', () => {
    const { container, rerender } = render(<DemoBar role="teacher" onSwitchRole={() => {}} onShowGuide={() => {}} onExit={() => {}} />);
    expect(container.textContent).toContain('학생 화면으로');
    rerender(<DemoBar role="student" onSwitchRole={() => {}} onShowGuide={() => {}} onExit={() => {}} />);
    expect(container.textContent).toContain('선생님 화면으로');
  });

  it('체험 끝내기는 한 번 더 확인한 뒤에만 실행한다(기록이 지워지니까)', () => {
    const onExit = vi.fn();
    const { getByText } = render(<DemoBar role="teacher" onSwitchRole={() => {}} onShowGuide={() => {}} onExit={onExit} />);
    fireEvent.click(getByText('체험 끝내기'));
    expect(onExit).not.toHaveBeenCalled();
    expect(getByText('체험 기록이 모두 지워져요')).toBeTruthy();
    fireEvent.click(getByText('끝내기'));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('확인 단계에서 계속 체험을 고르면 원래대로 돌아간다', () => {
    const onExit = vi.fn();
    const { getByText, queryByText } = render(<DemoBar role="teacher" onSwitchRole={() => {}} onShowGuide={() => {}} onExit={onExit} />);
    fireEvent.click(getByText('체험 끝내기'));
    fireEvent.click(getByText('계속 체험'));
    expect(queryByText('체험 기록이 모두 지워져요')).toBeNull();
    expect(onExit).not.toHaveBeenCalled();
  });
});

describe('체험 안내', () => {
  it('처인초등학교·가상 이름·실제 AI 연결을 안내한다', () => {
    const { container } = render(<DemoGuide role="teacher" onClose={() => {}} />);
    expect(container.textContent).toContain('처인초등학교');
    expect(container.textContent).toContain('실제 AI');
    expect(container.textContent).toContain('이름, 답변과 기록은 모두 새로 만든 가상 자료');
    expect(container.textContent).not.toContain('AI 분석은 체험에서 예시 문장');
  });
  it('역할별 안내를 보여주고 Esc나 시작 버튼으로 닫힌다', () => {
    const onClose = vi.fn();
    const { getByRole, getByText } = render(<DemoGuide role="student" onClose={onClose} />);
    expect(getByRole('dialog').textContent).toContain('이서연');
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(getByText('둘러보기 시작'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('체험 화면 제어', () => {
  it('관리자 실제 AI의 모델과 실패 상태를 체험 표시줄에 보여준다', async () => {
    const { container } = render(<DemoRoot role="student" login={() => Promise.resolve(true)} loadAiStatus={() => Promise.resolve({ status: 'ready', model: 'configured-model' })} />);
    await act(async () => {});
    expect(container.textContent).toContain('실제 AI · configured-model');
    await act(async () => { window.dispatchEvent(new CustomEvent('mte-demo-ai-error', { detail: '실제 AI 연결 실패' })); });
    expect(container.textContent).toContain('실제 AI 연결 실패');
  });
  it('로그인되는 동안 준비 화면을 보이고, 끝나면 표시줄과 첫 안내를 띄운다', async () => {
    let finish;
    const login = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
    const { container } = render(<DemoRoot role="teacher" login={login} />);
    expect(container.textContent).toContain('체험 교실을 준비하고 있어요');
    expect(container.querySelector('.mte-demo-bar')).toBeNull();
    await act(async () => { finish(true); });
    expect(container.querySelector('.mte-demo-loading')).toBeNull();
    expect(container.querySelector('.mte-demo-bar')).toBeTruthy();
    expect(container.querySelector('.mte-demo-guide')).toBeTruthy();
  });

  it('체험 중 앱의 로그아웃으로 로그인 화면이 뜨면 체험을 끝낸다', async () => {
    const onExit = vi.fn();
    render(<DemoRoot role="teacher" login={() => Promise.resolve(true)} onExit={onExit} watchIntervalMs={10} />);
    await act(async () => {});
    expect(onExit).not.toHaveBeenCalled();
    const login = document.createElement('div');
    login.id = 'login-screen';
    document.body.appendChild(login);
    await act(async () => { await new Promise((r) => setTimeout(r, 40)); });
    expect(onExit).toHaveBeenCalledTimes(1);
    login.remove();
  });

  it('들어가지 못하면 안내와 함께 처음 화면으로 돌아갈 방법을 준다', async () => {
    const { container } = render(<DemoRoot role="student" login={() => Promise.resolve(false)} />);
    await act(async () => {});
    expect(container.textContent).toContain('체험 교실에 들어가지 못했어요');
  });
});
