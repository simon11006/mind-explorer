// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';

vi.mock('../../src/ui/kfd-history/useKfdHistory.js', () => ({
  useKfdHistory: vi.fn(),
}));

import { KfdHistoryCard } from '../../src/ui/kfd-history/KfdHistoryCard.jsx';
import { useKfdHistory } from '../../src/ui/kfd-history/useKfdHistory.js';

beforeEach(() => {
  vi.clearAllMocks();
  window.AppState = { currentUser: { name: '권율', school: 'A초', grade: '4', class: '1', number: '1' } };
});

afterEach(() => {
  cleanup();
  delete window.AppState;
});

describe('KfdHistoryCard', () => {
  it('shows loading state', () => {
    useKfdHistory.mockReturnValue({ loading: true, test: null });
    render(<KfdHistoryCard />);
    expect(screen.getByText(/불러오는 중/)).toBeTruthy();
  });

  it('shows empty state when no test exists', () => {
    useKfdHistory.mockReturnValue({ loading: false, test: null });
    render(<KfdHistoryCard />);
    expect(screen.getByText(/아직 완료한 우리 가족 그림탐험 검사가 없어요/)).toBeTruthy();
  });

  it('shows a card with a 결과 보기 button when a test exists', () => {
    useKfdHistory.mockReturnValue({
      loading: false,
      test: { date: '2026-07-08', drawing: 'data:image/png;base64,x', analysis: { greeting: '안녕' } },
    });
    render(<KfdHistoryCard />);
    expect(screen.getByText('2026-07-08')).toBeTruthy();
    expect(screen.getByRole('button', { name: '결과 보기' })).toBeTruthy();
  });

  it('opens a result modal on click and closes it again', () => {
    useKfdHistory.mockReturnValue({
      loading: false,
      test: { date: '2026-07-08', drawing: 'data:image/png;base64,x', analysis: { greeting: '탐험 완료!' } },
    });
    render(<KfdHistoryCard />);
    fireEvent.click(screen.getByRole('button', { name: '결과 보기' }));
    expect(screen.getByText('탐험 완료!')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(screen.queryByText('탐험 완료!')).toBeNull();
  });
});
