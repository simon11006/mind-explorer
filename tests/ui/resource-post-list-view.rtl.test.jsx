// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { ResourcePostListView } from '../../src/ui/teacher-resource-share/ResourcePostListView.jsx';

afterEach(cleanup);

const SAMPLE_POSTS = [
  {
    id: 'p1', postNumber: 1, title: '감정 수업 자료', authorName: '박선생', authorSchool: 'A초',
    dateLabel: '2026-06-01', views: 42, likeCount: 5, commentCount: 3, hasFiles: true,
    grades: [{ label: '5학년', className: 'grade-5' }],
    subjects: [{ label: '국어', className: 'subject-korean' }],
    moduleTag: { label: 'SCT', className: 'module-sct' },
  },
  {
    id: 'p2', postNumber: 2, title: 'HTP 설명 파일', authorName: '김선생', authorSchool: 'B중',
    dateLabel: '2026-06-02', views: 10, likeCount: 2, commentCount: 1, hasFiles: false,
    grades: [], subjects: [], moduleTag: null,
  },
];

describe('ResourcePostListView (RTL)', () => {
  it('renders empty state when totalCount=0', () => {
    const { container } = render(<ResourcePostListView totalCount={0} />);
    expect(container.querySelector('.empty-state')).toBeTruthy();
    expect(container.textContent).toContain('아직 공유된 자료가 없습니다');
  });

  it('calls onShowResourceWrite when 글쓰기 clicked in empty state', () => {
    const onShowResourceWrite = vi.fn();
    const { container } = render(<ResourcePostListView totalCount={0} onShowResourceWrite={onShowResourceWrite} />);
    const writeBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('글쓰기'));
    fireEvent.click(writeBtn);
    expect(onShowResourceWrite).toHaveBeenCalledTimes(1);
  });

  it('renders board table with post rows when posts provided', () => {
    const { container } = render(<ResourcePostListView posts={SAMPLE_POSTS} totalCount={2} />);
    expect(container.querySelector('.board-table')).toBeTruthy();
    const rows = container.querySelectorAll('.board-row');
    expect(rows.length).toBe(2);
  });

  it('renders post title text', () => {
    const { container } = render(<ResourcePostListView posts={SAMPLE_POSTS} totalCount={2} />);
    expect(container.textContent).toContain('감정 수업 자료');
    expect(container.textContent).toContain('HTP 설명 파일');
  });

  it('renders total count in header', () => {
    const { container } = render(<ResourcePostListView posts={SAMPLE_POSTS} totalCount={2} />);
    expect(container.textContent).toContain('총');
    expect(container.textContent).toContain('2');
    expect(container.textContent).toContain('개의 자료');
  });

  it('renders sort select dropdown', () => {
    const { container } = render(<ResourcePostListView posts={SAMPLE_POSTS} totalCount={2} />);
    const select = container.querySelector('#sort-select');
    expect(select).toBeTruthy();
  });

  it('calls onSortChange when sort changed', () => {
    const onSortChange = vi.fn();
    const { container } = render(
      <ResourcePostListView posts={SAMPLE_POSTS} totalCount={2} onSortChange={onSortChange} />
    );
    const select = container.querySelector('#sort-select');
    fireEvent.change(select, { target: { value: 'popular' } });
    expect(onSortChange).toHaveBeenCalledWith('popular');
  });

  it('shows paperclip icon for posts with files', () => {
    const { container } = render(<ResourcePostListView posts={SAMPLE_POSTS} totalCount={2} />);
    expect(container.querySelector('.file-icon')).toBeTruthy();
  });

  it('does not render pagination when one page', () => {
    const { container } = render(
      <ResourcePostListView posts={SAMPLE_POSTS} totalCount={2} postsPerPage={10} />
    );
    expect(container.querySelector('.pagination')).toBeFalsy();
  });

  it('renders pagination when multiple pages', () => {
    const { container } = render(
      <ResourcePostListView posts={SAMPLE_POSTS} totalCount={25} postsPerPage={10} currentPage={1} />
    );
    expect(container.querySelector('.pagination')).toBeTruthy();
  });

  it('calls onChangePage when next page button clicked', () => {
    const onChangePage = vi.fn();
    const { container } = render(
      <ResourcePostListView posts={SAMPLE_POSTS} totalCount={25} postsPerPage={10} currentPage={1} onChangePage={onChangePage} />
    );
    const nextBtn = Array.from(container.querySelectorAll('.page-btn')).find(b => b.textContent.includes('다음'));
    fireEvent.click(nextBtn);
    expect(onChangePage).toHaveBeenCalledWith(2);
  });
});
