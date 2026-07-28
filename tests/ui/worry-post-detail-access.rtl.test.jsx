// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup, waitFor } from '@testing-library/react';

const mockPost = vi.hoisted(() => ({
  id: 'post-1',
  title: '다른 반 고민',
  content: '내용',
  school: '한국초',
  grade: '4',
  class: '2',
  authorId: 'other-student',
  comments: [],
  reactions: {},
}));

vi.mock('../../src/data/worry-post-actions.js', () => ({
  fetchWorryPost: vi.fn(() => Promise.resolve(mockPost)),
}));

import { WorryPostDetail } from '../../src/ui/worry-board/WorryPostDetail.jsx';

afterEach(cleanup);

describe('WorryPostDetail — 다른 반 게시글 접근 차단', () => {
  it('다른 반 학생이 postId를 직접 열람 시도하면 내용 대신 접근 차단 문구를 보여준다', async () => {
    const activeUser = { id: 'me', school: '한국초', grade: '4', class: '1' };
    render(<WorryPostDetail postId="post-1" activeUser={activeUser} onBack={vi.fn()} />);

    await waitFor(() => expect(screen.getByText('다른 반의 게시글에는 접근할 수 없습니다.')).toBeTruthy());
    expect(screen.queryByText('다른 반 고민')).toBeNull();
  });

  it('같은 반 학생은 게시글 내용을 정상적으로 볼 수 있다', async () => {
    const activeUser = { id: 'me', school: '한국초', grade: '4', class: '2' };
    render(<WorryPostDetail postId="post-1" activeUser={activeUser} onBack={vi.fn()} />);

    await waitFor(() => expect(screen.getByText('다른 반 고민')).toBeTruthy());
    expect(screen.queryByText('다른 반의 게시글에는 접근할 수 없습니다.')).toBeNull();
  });
});
