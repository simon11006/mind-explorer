// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react';
import { AI_MODEL_CATALOG, formatPrice, getModelPrice } from '../../src/data/ai-model-catalog.js';
import { AI_PROVIDERS } from '../../src/services/ai-gateway.js';
import { AiKeySettings } from '../../src/ui/teacher-settings/AiKeySettings.jsx';
import { AiModelSettings } from '../../src/ui/teacher-settings/AiModelSettings.jsx';

afterEach(cleanup);

const keyInput = () => screen.getByLabelText(/API 키$/);
const type = (element, value) => fireEvent.change(element, { target: { value } });

describe('교사의 API 키 설정', () => {
  const setup = (props = {}) => {
    const onSave = vi.fn().mockResolvedValue(true);
    const testConnection = vi.fn().mockResolvedValue({ ok: true, provider: 'openai', responseTime: 120 });
    render(<AiKeySettings apiKey="" onSave={onSave} testConnection={testConnection} {...props} />);
    return { onSave, testConnection };
  };

  it('Gemini와 OpenAI 중 하나만 고르고 키 입력 칸도 하나만 있다', () => {
    setup();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('radio', { name: /Gemini/ }).checked).toBe(true);
    expect(document.querySelectorAll('input[type="password"]')).toHaveLength(1);
    fireEvent.click(screen.getByRole('radio', { name: /OpenAI/ }));
    expect(screen.getByRole('radio', { name: /Gemini/ }).checked).toBe(false);
    expect(document.querySelectorAll('input[type="password"]')).toHaveLength(1);
  });

  it('교사는 모델을 정할 수 없다', () => {
    setup();
    expect(document.querySelector('select, datalist')).toBeNull();
    expect(screen.queryByLabelText(/모델/)).toBeNull();
  });

  it('저장된 키에 맞는 서비스를 보여 준다', () => {
    setup({ apiKey: 'sk-saved' });
    expect(screen.getByRole('radio', { name: /OpenAI/ }).checked).toBe(true);
    expect(keyInput().value).toBe('sk-saved');
  });

  it('서비스를 바꾸면 이전 서비스의 키를 비우고, 새 키를 저장해야 바뀐다고 알린다', () => {
    const { onSave } = setup({ apiKey: 'AIza-saved' });
    fireEvent.click(screen.getByRole('radio', { name: /OpenAI/ }));
    expect(keyInput().value).toBe('');
    expect(screen.getByText(/새 키를 저장하기 전까지/)).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('radio', { name: /Gemini/ }));
    expect(keyInput().value).toBe('AIza-saved');
  });

  it('서비스를 바꾼 뒤 빈 칸으로 저장해 실수로 키를 지우지 않게 한다', async () => {
    const { onSave } = setup({ apiKey: 'AIza-saved' });
    fireEvent.click(screen.getByRole('radio', { name: /OpenAI/ }));
    fireEvent.click(screen.getByRole('button', { name: /저장/ }));
    expect(await screen.findByText(/OpenAI.*키를 입력해주세요/)).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('서비스와 맞지 않는 키는 저장하지도 보내지도 않는다', async () => {
    const { onSave, testConnection } = setup();
    type(keyInput(), 'sk-abc');
    fireEvent.click(screen.getByRole('button', { name: /저장/ }));
    expect(await screen.findByText(/OpenAI를 선택해주세요/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /테스트/ }));
    expect(onSave).not.toHaveBeenCalled();
    expect(testConnection).not.toHaveBeenCalled();
  });

  it('맞는 키는 앞뒤 공백을 빼고 저장하고, 같은 서비스에서 비우면 키를 지운다', async () => {
    const { onSave } = setup({ apiKey: 'sk-old' });
    type(keyInput(), ' sk-new ');
    fireEvent.click(screen.getByRole('button', { name: /저장/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith('sk-new'));
    await waitFor(() => expect(screen.getByRole('button', { name: /저장/ }).disabled).toBe(false));
    type(keyInput(), '');
    fireEvent.click(screen.getByRole('button', { name: /저장/ }));
    await waitFor(() => expect(onSave).toHaveBeenLastCalledWith(''));
  });

  it('연결 확인 결과를 보여 준다', async () => {
    const { testConnection } = setup({ apiKey: 'sk-saved' });
    fireEvent.click(screen.getByRole('button', { name: /테스트/ }));
    expect(await screen.findByText(/정상적으로 작동합니다/)).toBeTruthy();
    expect(testConnection).toHaveBeenCalledWith('sk-saved');
    cleanup();
    setup({ apiKey: 'sk-saved', testConnection: vi.fn().mockResolvedValue({ ok: false, message: '잘못된 API 키입니다.' }) });
    fireEvent.click(screen.getByRole('button', { name: /테스트/ }));
    expect(await screen.findByText(/잘못된 API 키입니다/)).toBeTruthy();
  });

  it('OpenAI를 고르면 어린 학생의 개인정보에 필요한 설정을 알린다', () => {
    setup();
    expect(screen.queryByText(/데이터 무보관/)).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: /OpenAI/ }));
    expect(screen.getByText(/데이터 무보관/)).toBeTruthy();
  });
});

describe('관리자의 AI 모델 설정', () => {
  const models = { gemini: 'gemini-3.1-flash-lite', openai: 'gpt-6-luna' };
  const setup = (props = {}) => {
    const onSave = vi.fn(async (next) => next);
    const testConnection = vi.fn().mockResolvedValue({ ok: true, provider: 'openai', model: 'gpt-6.1-terra', responseTime: 90 });
    render(<AiModelSettings loadModels={async () => models} onSave={onSave} testConnection={testConnection} {...props} />);
    return { onSave, testConnection };
  };
  const select = (name) => screen.getByRole('combobox', { name: new RegExp(`${name}.*모델`) });
  const saveButton = () => screen.getByRole('button', { name: /모델 저장/ });

  it('두 서비스의 모델을 불러오고, 목록에서 고른 모델을 함께 저장한다', async () => {
    const { onSave } = setup();
    await waitFor(() => expect(select('Gemini').value).toBe(models.gemini));
    expect(select('OpenAI').value).toBe(models.openai);
    type(select('OpenAI'), 'gpt-6.1-terra');
    fireEvent.click(saveButton());
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ ...models, openai: 'gpt-6.1-terra' }));
    expect(await screen.findByText(/저장했습니다/)).toBeTruthy();
  });

  it('선택 목록과 요금표에서 모든 모델의 입력·출력 요금을 보여 준다', async () => {
    setup();
    await waitFor(() => expect(saveButton().disabled).toBe(false));
    const option = within(select('OpenAI')).getByRole('option', { name: /gpt-6-luna/ });
    expect(option.textContent).toContain('입력 $0.10');
    expect(option.textContent).toContain('출력 $0.50');
    Object.entries(AI_MODEL_CATALOG).forEach(([provider, { models: list }]) => {
      const table = screen.getByRole('table', { name: new RegExp(AI_PROVIDERS[provider].company) });
      list.forEach((model) => {
        const row = within(table).getByRole('row', { name: new RegExp(`^${model.id.replaceAll('.', '[.]')} `) });
        const price = getModelPrice(model);
        expect(row.textContent).toContain(formatPrice(price.input));
        expect(row.textContent).toContain(formatPrice(price.output));
      });
    });
    expect(screen.getAllByText(/100만 토큰/)).toHaveLength(2);
  });

  it('목록에 없는 모델도 직접 입력해 저장할 수 있고, 요금은 따로 확인하라고 알린다', async () => {
    const { onSave } = setup();
    await waitFor(() => expect(saveButton().disabled).toBe(false));
    type(select('OpenAI'), 'custom');
    const input = screen.getByRole('textbox', { name: /OpenAI.*직접 입력/ });
    expect(input.value).toBe('');
    expect(screen.getByText(/목록에 없는 모델입니다/)).toBeTruthy();
    type(input, 'new-model');
    fireEvent.click(saveButton());
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ ...models, openai: 'new-model' }));
  });

  it('이미 저장한 모델이 목록에 없어도 바꾸지 않고 그대로 보여 준다', async () => {
    const { onSave } = setup({ loadModels: async () => ({ ...models, openai: 'my-model' }) });
    await waitFor(() => expect(screen.getByRole('textbox', { name: /OpenAI.*직접 입력/ }).value).toBe('my-model'));
    fireEvent.click(saveButton());
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ ...models, openai: 'my-model' }));
  });

  it('직접 입력하는 중에 목록의 모델 이름을 써도 입력 칸이 사라지지 않는다', async () => {
    setup();
    await waitFor(() => expect(saveButton().disabled).toBe(false));
    type(select('OpenAI'), 'custom');
    type(screen.getByRole('textbox', { name: /OpenAI.*직접 입력/ }), 'gpt-6-luna');
    expect(screen.getByRole('textbox', { name: /OpenAI.*직접 입력/ }).value).toBe('gpt-6-luna');
  });

  it('불러오기 전이나 실패했을 때는 저장할 수 없어 기존 설정을 덮어쓰지 않는다', async () => {
    const { onSave } = setup({ loadModels: async () => { throw new Error('network'); } });
    expect(saveButton().disabled).toBe(true);
    expect(await screen.findByText(/불러오지 못했습니다/)).toBeTruthy();
    expect(saveButton().disabled).toBe(true);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('저장하기 전에 고른 모델을 확인할 수 있고 확인용 키는 저장하지 않는다', async () => {
    const { onSave, testConnection } = setup();
    await waitFor(() => expect(saveButton().disabled).toBe(false));
    type(select('OpenAI'), 'gpt-6.1-terra');
    type(screen.getByLabelText(/확인용 API 키/), 'sk-check');
    fireEvent.click(screen.getByRole('button', { name: /모델 확인/ }));
    await waitFor(() => expect(testConnection).toHaveBeenCalledWith('sk-check', { ...models, openai: 'gpt-6.1-terra' }));
    expect(await screen.findByText(/gpt-6.1-terra 모델이 정상적으로 작동합니다/)).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('저장하지 못하면 이유를 알린다', async () => {
    setup({ onSave: vi.fn().mockRejectedValue(new Error('모델 이름은 영문만')) });
    await waitFor(() => expect(saveButton().disabled).toBe(false));
    fireEvent.click(saveButton());
    expect(await screen.findByText(/모델 이름은 영문만/)).toBeTruthy();
  });
});
