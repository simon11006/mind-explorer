// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';

vi.mock('../../src/ui/kfd-history/useKfdHistory.js', () => ({
  useKfdHistory: vi.fn(),
}));

// KfdHistoryCard는 window.AppState가 아니라 app-classic.js가 export하는 실제 AppState
// 싱글턴을 직접 import해서 읽는다(window.AppState는 실제 앱에도 존재한 적이 없다) —
// legacy-globals.test.js와 동일한 패턴으로 그 import를 모킹한다.
const mockAppState = vi.hoisted(() => ({
  currentUser: { name: '권율', school: 'A초', grade: '4', class: '1', number: '1' },
}));

vi.mock('../../src/app/app-classic.js', () => ({
  AppState: mockAppState,
}));

import { KfdHistoryCard } from '../../src/ui/kfd-history/KfdHistoryCard.jsx';
import { useKfdHistory } from '../../src/ui/kfd-history/useKfdHistory.js';

beforeEach(() => {
  vi.clearAllMocks();
  mockAppState.currentUser = { name: '권율', school: 'A초', grade: '4', class: '1', number: '1' };
});

afterEach(() => {
  cleanup();
});

describe('KfdHistoryCard', () => {
  it('updates the KFD summary count after loading', () => {
    const countElement = document.createElement('div');
    countElement.id = 'kfd-total-count';
    countElement.dataset.countSuffix = '개';
    document.body.appendChild(countElement);
    useKfdHistory.mockReturnValue({ loading: false, test: null, count: 3 });

    render(<KfdHistoryCard />);

    expect(countElement.textContent).toBe('3개');
    countElement.remove();
  });

  it('shows loading state', () => {
    useKfdHistory.mockReturnValue({ loading: true, test: null });
    render(<KfdHistoryCard />);
    expect(screen.getByText(/불러오는 중/)).toBeTruthy();
  });

  it('passes the real AppState.currentUser (not window.AppState) into useKfdHistory', () => {
    useKfdHistory.mockReturnValue({ loading: false, test: null });
    render(<KfdHistoryCard />);
    expect(useKfdHistory).toHaveBeenCalledWith(mockAppState.currentUser);
  });

  it('shows empty state when no test exists', () => {
    useKfdHistory.mockReturnValue({ loading: false, test: null });
    render(<KfdHistoryCard />);
    expect(screen.getByText('우리 가족이 함께 무엇을 하는지 그리며 가족의 모습을 탐험해봐요.')).toBeTruthy();
    expect(screen.getByText(/아직 완료한 우리 가족 그림탐험 검사가 없어요/)).toBeTruthy();
  });

  it('shows every test as a card (newest first gets NEW) with the same date format as other tests', () => {
    useKfdHistory.mockReturnValue({
      loading: false,
      count: 2,
      tests: [
        { id: 'b', date: '2026-09-29', drawing: 'data:x', analysis: {} },
        { id: 'a', date: '2026-07-08', drawing: 'data:x', analysis: {} },
      ],
    });
    const { container } = render(<KfdHistoryCard />);
    expect(screen.getByText('2026.09.29')).toBeTruthy();
    expect(screen.getByText('2026.07.08')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: '결과 보기' })).toHaveLength(2);
    expect(container.querySelectorAll('.new-badge')).toHaveLength(1);
  });

  // 예전에는 카드 안의 작은 팝업으로만 떠서 다른 검사 결과지처럼 보이지 않았다.
  it('opens the full-screen result (window.showKfdResult) instead of a small popup', () => {
    const test = { id: 'b', date: '2026-09-29', drawing: 'data:x', analysis: { greeting: '탐험 완료!' } };
    useKfdHistory.mockReturnValue({ loading: false, count: 1, tests: [test] });
    window.showKfdResult = vi.fn();
    const { container } = render(<KfdHistoryCard />);
    fireEvent.click(screen.getByRole('button', { name: '결과 보기' }));
    expect(window.showKfdResult).toHaveBeenCalledWith(test);
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    delete window.showKfdResult;
  });

  it('still works with the older hook shape that only returns the latest test', () => {
    useKfdHistory.mockReturnValue({ loading: false, test: { date: '2026-07-08', drawing: 'data:x' } });
    render(<KfdHistoryCard />);
    expect(screen.getByText('2026.07.08')).toBeTruthy();
  });
});
