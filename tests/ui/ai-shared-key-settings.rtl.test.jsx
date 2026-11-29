// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { AiSharedKeySettings } from '../../src/ui/teacher-settings/AiSharedKeySettings.jsx';

afterEach(cleanup);

const place = (school, grade, cls) => ({ school, grade, class: cls });
const CLASSES = [
  { ...place('새봄초', '5', '1'), teachers: ['이교사'], studentCount: 20 },
  { ...place('한국초', '4', '1'), teachers: ['김교사'], studentCount: 21 },
  { ...place('한국초', '4', '2'), teachers: [], studentCount: 22 },
];

async function setup({ apiKey = 'sk-admin', consented = true, classes = [], ...props } = {}) {
  const onSaveKey = vi.fn().mockResolvedValue(undefined);
  const onSaveClasses = vi.fn(async (next) => next);
  render(
    <AiSharedKeySettings
      loadSettings={async () => ({ apiKey, consented, classes })}
      onAgree={vi.fn().mockResolvedValue(undefined)}
      onWithdraw={vi.fn().mockResolvedValue(undefined)}
      loadClasses={async () => CLASSES}
      onSaveKey={onSaveKey}
      onSaveClasses={onSaveClasses}
      testConnection={vi.fn()}
      {...props}
    />,
  );
  return { onSaveKey, onSaveClasses };
}

const box = (name) => screen.findByRole('checkbox', { name });
const saveButton = () => screen.getByRole('button', { name: /학급 연결 저장/ });

describe('관리자의 학급 연결 설정', () => {
  it('저장된 관리자 키와 이미 연결된 학급을 보여 준다', async () => {
    await setup({ classes: [place('한국초', '4', '1')] });
    expect((await box(/4학년 1반/)).checked).toBe(true);
    expect((await box(/4학년 2반/)).checked).toBe(false);
    expect(document.querySelector('input[type="password"]').value).toBe('sk-admin');
    expect(screen.getByText(/1개 학급 선택/)).toBeTruthy();
  });

  it('학교를 누르면 그 학교의 학급만 모두 선택되고, 다시 누르면 모두 해제된다', async () => {
    const { onSaveClasses } = await setup();
    fireEvent.click(await box(/한국초 전체/));
    expect((await box(/4학년 1반/)).checked).toBe(true);
    expect((await box(/4학년 2반/)).checked).toBe(true);
    expect((await box(/5학년 1반/)).checked).toBe(false);
    fireEvent.click(saveButton());
    await waitFor(() => expect(onSaveClasses).toHaveBeenCalledWith([place('한국초', '4', '1'), place('한국초', '4', '2')]));
    expect(await screen.findByText(/2개 학급을 연결했습니다/)).toBeTruthy();
    fireEvent.click(await box(/한국초 전체/));
    expect(screen.getByText(/0개 학급 선택/)).toBeTruthy();
  });

  it('학급을 하나씩 고를 수 있고, 일부만 고른 학교는 따로 표시한다', async () => {
    await setup();
    fireEvent.click(await box(/4학년 2반/));
    const school = await box(/한국초 전체/);
    expect(school.checked).toBe(false);
    expect(school.indeterminate).toBe(true);
  });

  it('관리자 키를 저장하기 전에는 학급을 연결할 수 없다', async () => {
    const { onSaveKey, onSaveClasses } = await setup({ apiKey: '' });
    fireEvent.click(await box(/4학년 1반/));
    expect(saveButton().disabled).toBe(true);
    expect(screen.getByText(/동의하고 관리자 API 키를 저장/)).toBeTruthy();
    fireEvent.change(document.querySelector('input[type="password"]'), { target: { value: 'AIza-admin' } });
    fireEvent.click(screen.getByRole('button', { name: /^ ?저장$/ }));
    await waitFor(() => expect(onSaveKey).toHaveBeenCalledWith('AIza-admin'));
    await waitFor(() => expect(saveButton().disabled).toBe(false));
    expect(onSaveClasses).not.toHaveBeenCalled();
  });

  it('관리자가 동의하기 전에는 키를 저장하거나 학급을 연결할 수 없다', async () => {
    const { onSaveKey } = await setup({ consented: false });
    fireEvent.click(await box(/4학년 1반/));
    expect(saveButton().disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /^ ?저장$/ }));
    expect(await screen.findByText(/먼저 위의 AI 사용 동의를 완료해주세요/)).toBeTruthy();
    expect(onSaveKey).not.toHaveBeenCalled();
    document.querySelectorAll('.ai-consent-item input').forEach((item) => fireEvent.click(item));
    fireEvent.click(screen.getByRole('button', { name: '동의하기' }));
    await waitFor(() => expect(saveButton().disabled).toBe(false));
  });

  it('교사 키를 먼저 쓰고, 선택하지 않은 학급은 교사가 키를 입력해야 한다고 안내한다', async () => {
    await setup();
    expect(await screen.findByText(/교사가 자기 키를 입력하면 그 키를 먼저 사용합니다.*선택하지 않은 학급은 교사가 키를 입력해야/s)).toBeTruthy();
  });

  it('키가 지워진 상태에서도 연결했던 학급은 모두 해제할 수 있다', async () => {
    const { onSaveClasses } = await setup({ apiKey: '', classes: [place('한국초', '4', '1')] });
    fireEvent.click(await box(/4학년 1반/));
    fireEvent.click(saveButton());
    await waitFor(() => expect(onSaveClasses).toHaveBeenCalledWith([]));
  });

  it('지금은 교사도 학생도 없는 연결 학급도 보여 주어 해제할 수 있다', async () => {
    const { onSaveClasses } = await setup({ classes: [place('없어진초', '6', '3')] });
    const stale = await box(/6학년 3반.*등록된 교사와 학생이 없음/);
    expect(stale.checked).toBe(true);
    fireEvent.click(stale);
    fireEvent.click(saveButton());
    await waitFor(() => expect(onSaveClasses).toHaveBeenCalledWith([]));
  });

  it('학교 이름으로 찾아도 보이지 않는 학교의 선택은 유지된다', async () => {
    const { onSaveClasses } = await setup({ classes: [place('새봄초', '5', '1')] });
    await box(/5학년 1반/);
    fireEvent.change(screen.getByLabelText('학교 찾기'), { target: { value: '한국' } });
    expect(screen.queryByRole('checkbox', { name: /5학년 1반/ })).toBeNull();
    fireEvent.click(await box(/4학년 1반/));
    fireEvent.click(saveButton());
    await waitFor(() => expect(onSaveClasses).toHaveBeenCalledWith([place('새봄초', '5', '1'), place('한국초', '4', '1')]));
  });

  it('불러오지 못하면 기존 설정을 덮어쓸 수 없게 한다', async () => {
    await setup({ loadSettings: async () => { throw new Error('network'); } });
    expect(await screen.findByText(/불러오지 못했습니다/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /저장/ })).toBeNull();
  });

  it('저장하지 못하면 실패했다고 알린다', async () => {
    await setup({ onSaveClasses: vi.fn().mockRejectedValue(new Error('network')) });
    fireEvent.click(await box(/4학년 1반/));
    fireEvent.click(saveButton());
    expect(await screen.findByText(/학급 연결을 저장하지 못했습니다/)).toBeTruthy();
  });
});
