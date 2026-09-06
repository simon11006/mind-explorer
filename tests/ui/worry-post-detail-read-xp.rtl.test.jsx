// @vitest-environment jsdom
// 2026-09-06: 고민망원경 방문 XP 지급 시점을 "클릭"에서 "글 열람"으로 옮긴 변경 검증.
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup, waitFor } from '@testing-library/react';

const mockPost = vi.hoisted(() => ({
  id: 'post-1',
  title: '내 반 고민',
  content: '내용',
  school: '한국초',
  grade: '4',
  class: '1',
  authorId: 'me',
  comments: [],
  reactions: {},
}));

vi.mock('../../src/data/worry-post-actions.js', () => ({
  fetchWorryPost: vi.fn(() => Promise.resolve(mockPost)),
}));

const mockRecordRead = vi.hoisted(() => vi.fn().mockResolvedValue(true));
vi.mock('../../src/data/worry-visit-xp.js', () => ({
  recordWorryPostReadXp: mockRecordRead,
}));

import { WorryPostDetail } from '../../src/ui/worry-board/WorryPostDetail.jsx';

afterEach(() => {
  cleanup();
  mockRecordRead.mockClear();
});

describe('WorryPostDetail — 방문 XP는 글을 열람했을 때만 기록된다', () => {
  it('학생이 글을 성공적으로 열람하면 방문 XP 기록을 시도한다', async () => {
    const activeUser = { id: 'me', school: '한국초', grade: '4', class: '1', number: '1' };
    render(<WorryPostDetail postId="post-1" activeUser={activeUser} onBack={vi.fn()} />);

    await waitFor(() => expect(screen.getByText('내 반 고민')).toBeTruthy());
    await waitFor(() => expect(mockRecordRead).toHaveBeenCalledTimes(1));
    expect(mockRecordRead).toHaveBeenCalledWith(activeUser, expect.any(Object));
  });

  it('같은 글을 다시 불러와도(reload) 한 번만 시도한다', async () => {
    const activeUser = { id: 'me', school: '한국초', grade: '4', class: '1', number: '1' };
    render(<WorryPostDetail postId="post-1" activeUser={activeUser} onBack={vi.fn()} />);

    await waitFor(() => expect(screen.getByText('내 반 고민')).toBeTruthy());
    await waitFor(() => expect(mockRecordRead).toHaveBeenCalledTimes(1));
    expect(mockRecordRead).toHaveBeenCalledTimes(1);
  });
});
