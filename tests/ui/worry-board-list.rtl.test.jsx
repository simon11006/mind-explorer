// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { WorryBoardList } from '../../src/ui/worry-board/WorryBoardList.jsx';

/*
 * 2026-07-11: 교사 대시보드 탭에서는 .worry-module-header(🔭 미니 헤더)가
 * #worry-module/.module-screen 조상 없이 렌더돼 배경 그라데이션 CSS가 적용되지
 * 않으면서도 자식 h2/p는 흰 글자색을 강제로 물려받아 "흰 화면"처럼 보였다.
 * 상단 공통 헤더와 내용이 중복되기도 해서, 교사 탭에서는 hideHeader로 아예 생략한다.
 */

afterEach(cleanup);

function listState() {
  return {
    role: { isRealTeacher: true, isRealAdmin: false, isStudent: false },
    loading: false,
    error: null,
    posts: [],
    totalPosts: 0,
    start: 0,
    page: 1,
    totalPages: 1,
    setPage: vi.fn(),
    search: vi.fn(),
    resetSearch: vi.fn(),
    filterByEmotionTag: vi.fn(),
    activeEmotionTag: 'all',
    unsolvedOnly: false,
    toggleUnsolvedOnly: vi.fn(),
    reload: vi.fn(),
  };
}

describe('WorryBoardList (RTL) — 미니 헤더 표시 여부', () => {
  it('기본값(hideHeader 미지정)에서는 🔭 미니 헤더를 그대로 보여준다(학생 화면 기존 동작 유지)', () => {
    const { container } = render(
      <WorryBoardList userData={{}} role={listState().role} list={listState()} onOpenPost={vi.fn()} onWrite={vi.fn()} />
    );
    expect(container.querySelector('.worry-module-header')).toBeTruthy();
    expect(container.textContent).toContain('고민 망원경');
  });

  it('hideHeader=true면 미니 헤더를 생략한다(교사 탭 — 상단 공통 헤더와 중복 방지)', () => {
    const { container } = render(
      <WorryBoardList userData={{}} role={listState().role} list={listState()} onOpenPost={vi.fn()} onWrite={vi.fn()} hideHeader />
    );
    expect(container.querySelector('.worry-module-header')).toBeNull();
    // 목록 본문(검색/필터)은 여전히 렌더된다.
    expect(container.querySelector('#worry-list')).toBeTruthy();
    expect(container.textContent).toContain('어떤 감정의 고민을 찾고 있나요?');
  });
});
