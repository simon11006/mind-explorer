// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, act } from '@testing-library/react';
import { AI_CONSENT_ITEMS, isAiConsentValid } from '../../src/data/ai-consent.js';
import { AiTeacherSettings } from '../../src/ui/teacher-settings/AiTeacherSettings.jsx';
import { AiConsentPrompt } from '../../src/ui/ai-consent/AiConsentPrompt.jsx';
import { AiSignupSettings, readSignupAi } from '../../src/ui/ai-consent/AiSignupSettings.jsx';

afterEach(cleanup);

const CLASS = { school: '한국초', grade: '4', class: '1' };
const checkAll = () => screen.getAllByRole('checkbox').filter((box) => !box.checked).forEach((box) => fireEvent.click(box));
const typeKey = (value) => fireEvent.change(document.querySelector('input[type="password"]'), { target: { value } });

describe('교사 설정', () => {
  function setup(initial, props = {}) {
    let state = { hasOwnKey: false, connected: false, consented: true, ...initial };
    const onAgree = vi.fn(async () => { state = { ...state, consented: true }; });
    const onWithdraw = vi.fn(async () => { state = { ...state, consented: false }; });
    const onSaveKey = vi.fn(async (key) => { state = { ...state, hasOwnKey: key !== '' }; return true; });
    render(
      <AiTeacherSettings
        apiKey={props.apiKey || ''}
        loadState={async () => state}
        onAgree={onAgree}
        onWithdraw={onWithdraw}
        onSaveKey={onSaveKey}
        testConnection={vi.fn()}
        {...props}
      />,
    );
    return { onAgree, onWithdraw, onSaveKey };
  }

  it('관리자가 선택한 학급에는 자동으로 연결되어 AI를 쓸 수 있다고 안내한다', async () => {
    setup({ connected: true });
    expect(await screen.findByText(/API가 자동으로 연결되어 있어 AI 분석 기능을 사용할 수 있습니다/)).toBeTruthy();
  });

  it('선택되지 않은 학급에는 교사가 직접 키를 입력해야 한다고 안내한다', async () => {
    setup({});
    expect(await screen.findByText(/선생님의 API 키를 입력해야 합니다/)).toBeTruthy();
    expect(screen.queryByText(/자동으로 연결되어 있어/)).toBeNull();
  });

  it('교사 키가 있어도 관리자 API에 이미 연결되어 있다고 알리고, 교사 키를 먼저 쓴다고 안내한다', async () => {
    setup({ connected: true, hasOwnKey: true }, { apiKey: 'sk-own' });
    const message = await screen.findByText(/이미 관리자 API에 연결되어 있습니다.*직접 입력한 API 키를 먼저 사용합니다/);
    expect(message.textContent).toContain('키를 지우면 연결된 관리자 API를 사용합니다');
    expect(message.textContent).not.toContain('동의하면');
  });

  it('교사 키가 있고 연결된 학급이라도 동의 전에는 동의가 필요하다고 함께 알린다', async () => {
    setup({ connected: true, hasOwnKey: true, consented: false }, { apiKey: 'sk-own' });
    expect(await screen.findByText(/이미 관리자 API에 연결되어 있습니다.*먼저 사용합니다.*동의하면 사용할 수 있습니다/)).toBeTruthy();
  });

  it('연결되지 않은 학급에서 교사 키를 쓰면 관리자 API에 연결되어 있다고 하지 않는다', async () => {
    setup({ hasOwnKey: true }, { apiKey: 'sk-own' });
    const message = await screen.findByText(/직접 입력한 API 키를 사용합니다/);
    expect(message.textContent).not.toContain('관리자 API에 연결');
  });

  it('연결된 학급에서 자기 키를 저장하거나 지우면 안내도 바뀐다', async () => {
    const { onSaveKey } = setup({ connected: true });
    await screen.findByText(/자동으로 연결되어 있어/);
    typeKey('AIza-own');
    fireEvent.click(screen.getByRole('button', { name: /^ ?저장$/ }));
    expect(await screen.findByText(/직접 입력한 API 키를 먼저 사용합니다/)).toBeTruthy();
    expect(onSaveKey).toHaveBeenCalledWith('AIza-own');
    typeKey('');
    fireEvent.click(screen.getByRole('button', { name: /^ ?저장$/ }));
    expect(await screen.findByText(/자동으로 연결되어 있어/)).toBeTruthy();
  });

  it('동의 전에는 연결된 학급도 먼저 동의하라고 알리고, 모두 체크해야 동의할 수 있다', async () => {
    const { onAgree } = setup({ connected: true, consented: false });
    expect(await screen.findByText(/API가 자동으로 연결되어 있습니다.*동의하면/)).toBeTruthy();
    const agree = screen.getByRole('button', { name: /동의하기/ });
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(AI_CONSENT_ITEMS.length);
    boxes.forEach((box) => expect(box.checked).toBe(false));
    expect(agree.disabled).toBe(true);
    boxes.slice(1).forEach((box) => fireEvent.click(box));
    expect(agree.disabled).toBe(true);
    fireEvent.click(boxes[0]);
    fireEvent.click(agree);
    expect(await screen.findByText(/AI 분석 기능을 사용할 수 있습니다/)).toBeTruthy();
    expect(onAgree).toHaveBeenCalledTimes(1);
  });

  it('받는 회사, 보내는 정보, 동의하지 않을 때의 내용을 동의하기 전에 보여 준다', async () => {
    setup({ consented: false });
    await screen.findByRole('button', { name: /동의하기/ });
    ['정보를 받는 곳', '보내는 정보', '보내는 목적', '보내는 방법과 장소', '보관 기간', '동의하지 않을 때', '보호자', 'Google', 'OpenAI']
      .forEach((text) => expect(document.body.textContent, text).toContain(text));
  });

  it('동의하기 전에는 새 키를 저장할 수 없지만, 쓰던 키는 지울 수 있다', async () => {
    const { onSaveKey } = setup({ consented: false, hasOwnKey: true }, { apiKey: 'sk-own' });
    await screen.findByRole('button', { name: /동의하기/ });
    typeKey('sk-new');
    fireEvent.click(screen.getByRole('button', { name: /^ ?저장$/ }));
    expect(await screen.findByText(/먼저 위의 AI 사용 동의를 완료해주세요/)).toBeTruthy();
    expect(onSaveKey).not.toHaveBeenCalled();
    typeKey('');
    fireEvent.click(screen.getByRole('button', { name: /^ ?저장$/ }));
    await waitFor(() => expect(onSaveKey).toHaveBeenCalledWith(''));
  });

  it('동의한 뒤에는 확인을 거쳐 철회할 수 있다', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    const { onWithdraw } = setup({ connected: true });
    const withdraw = await screen.findByRole('button', { name: /동의 철회/ });
    fireEvent.click(withdraw);
    expect(onWithdraw).not.toHaveBeenCalled();
    fireEvent.click(withdraw);
    expect(await screen.findByRole('button', { name: /동의하기/ })).toBeTruthy();
    expect(onWithdraw).toHaveBeenCalledTimes(1);
    confirm.mockRestore();
  });

  it('동의를 저장하지 못하거나 상태를 불러오지 못하면 알린다', async () => {
    setup({ consented: false }, { onAgree: vi.fn().mockRejectedValue(new Error('network')) });
    await screen.findByRole('button', { name: /동의하기/ });
    checkAll();
    fireEvent.click(screen.getByRole('button', { name: /동의하기/ }));
    expect(await screen.findByText(/동의를 저장하지 못했습니다/)).toBeTruthy();
    cleanup();
    setup({}, { loadState: async () => { throw new Error('network'); } });
    expect(await screen.findByText(/AI 연결 상태를 불러오지 못했습니다/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^ ?저장$/ })).toBeNull();
  });
});

describe('로그인한 교사에게 보여 주는 동의 안내', () => {
  it('모두 확인하고 동의하면 저장한 뒤 닫는다', async () => {
    const onAgree = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(<AiConsentPrompt onAgree={onAgree} onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: /AI 사용 동의/ })).toBeTruthy();
    checkAll();
    fireEvent.click(screen.getByRole('button', { name: /동의하기/ }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onAgree).toHaveBeenCalledTimes(1);
  });

  it('나중에 하기를 누르면 동의를 저장하지 않고 닫는다', () => {
    const onAgree = vi.fn();
    const onClose = vi.fn();
    render(<AiConsentPrompt onAgree={onAgree} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: /나중에/ }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onAgree).not.toHaveBeenCalled();
  });
});

describe('회원가입', () => {
  const setup = () => render(<AiSignupSettings />);

  it('키를 입력하지 않으면 AI 동의 없이 가입할 수 있다', () => {
    setup();
    expect(screen.getByText(/선택사항/)).toBeTruthy();
    expect(readSignupAi(CLASS)).toEqual({ apiKey: '', consent: null, problem: '' });
  });

  it('Gemini와 OpenAI 중 하나만 고르고 키도 하나만 입력한다', () => {
    setup();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    typeKey('AIza-mine');
    fireEvent.click(screen.getByRole('radio', { name: /OpenAI/ }));
    expect(document.querySelectorAll('input[type="password"]')).toHaveLength(1);
    expect(document.querySelector('input[type="password"]').value).toBe('');
  });

  it('키를 입력하면 AI 동의를 모두 해야 하고, 동의 기록은 가입한 학급과 함께 만든다', () => {
    setup();
    typeKey(' AIza-mine ');
    expect(readSignupAi(CLASS).problem).toContain('동의');
    checkAll();
    const result = readSignupAi(CLASS);
    expect(result).toMatchObject({ apiKey: 'AIza-mine', problem: '' });
    expect(isAiConsentValid(result.consent, CLASS)).toBe(true);
  });

  it('선택한 서비스와 다른 키면 가입하기 전에 알린다', () => {
    setup();
    typeKey('sk-mine');
    checkAll();
    expect(readSignupAi(CLASS).problem).toContain('OpenAI를 선택');
  });

  it('키가 없어도 미리 동의할 수 있지만, 일부만 체크하면 동의로 기록하지 않는다', () => {
    setup();
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    expect(readSignupAi(CLASS)).toEqual({ apiKey: '', consent: null, problem: '' });
    checkAll();
    expect(isAiConsentValid(readSignupAi(CLASS).consent, CLASS)).toBe(true);
  });

  it('가입 창을 닫았다가 다시 열면 이전 입력이 남지 않는다', () => {
    setup();
    typeKey('AIza-old');
    checkAll();
    act(() => cleanup());
    expect(readSignupAi(CLASS)).toEqual({ apiKey: '', consent: null, problem: '' });
    setup();
    expect(document.querySelector('input[type="password"]').value).toBe('');
    screen.getAllByRole('checkbox').forEach((box) => expect(box.checked).toBe(false));
  });
});
