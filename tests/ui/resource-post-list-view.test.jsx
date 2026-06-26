import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { ResourcePostListView } from '../../src/ui/teacher-resource-share/ResourcePostListView.jsx';

function collectText(node, acc = []) {
  if (node == null) return acc;
  if (typeof node === 'string') { acc.push(node); return acc; }
  if (typeof node === 'number') { acc.push(String(node)); return acc; }
  if (Array.isArray(node)) { node.forEach((c) => collectText(c, acc)); return acc; }
  if (typeof node !== 'object') return acc;
  if (typeof node.type === 'function') {
    try { collectText(node.type(node.props || {}), acc); } catch (_) {}
    return acc;
  }
  const ch = node.props?.children;
  if (ch != null) collectText(ch, acc);
  return acc;
}

function hasText(node, text) {
  return collectText(node).join('').includes(text);
}

function flatten(node, out = []) {
  if (node == null) return out;
  if (typeof node === 'string' || typeof node === 'number') return out;
  if (Array.isArray(node)) { node.forEach((c) => flatten(c, out)); return out; }
  if (typeof node !== 'object') return out;
  if (typeof node.type === 'function') {
    try { flatten(node.type(node.props || {}), out); } catch (_) {}
    return out;
  }
  out.push(node);
  const ch = node.props?.children;
  if (Array.isArray(ch)) ch.forEach((c) => flatten(c, out));
  else if (ch != null) flatten(ch, out);
  return out;
}

const SAMPLE_POST = {
  id: 'post-1',
  postNumber: 1,
  grades: [{ className: 'tag-grade', label: '4학년' }],
  subjects: [{ className: 'tag-subject', label: '국어' }],
  moduleTag: { className: 'tag-module', label: '감정나침반' },
  title: '샘플 게시글 제목',
  hasFiles: false,
  authorName: '김선생',
  authorSchool: '마음초등학교',
  dateLabel: '2026-06-26',
  views: 10,
  likeCount: 5,
  commentCount: 3,
};

describe('ResourcePostListView', () => {
  it('renders empty state when totalCount=0', () => {
    const tree = ResourcePostListView({ totalCount: 0 });
    expect(hasText(tree, '아직 공유된 자료가 없습니다')).toBe(true);
  });

  it('renders write button in empty state', () => {
    const onShowResourceWrite = vi.fn();
    const tree = ResourcePostListView({ totalCount: 0, onShowResourceWrite });
    const nodes = flatten(tree);
    const btns = nodes.filter(n => n.type === 'button');
    expect(btns.length).toBeGreaterThan(0);
  });

  it('renders post rows when posts provided', () => {
    const tree = ResourcePostListView({ posts: [SAMPLE_POST], totalCount: 1 });
    expect(hasText(tree, '샘플 게시글 제목')).toBe(true);
    expect(hasText(tree, '김선생')).toBe(true);
    expect(hasText(tree, '마음초등학교')).toBe(true);
  });

  it('renders total count in board stats', () => {
    const tree = ResourcePostListView({ posts: [SAMPLE_POST], totalCount: 42 });
    expect(hasText(tree, '42')).toBe(true);
  });

  it('renders views and likes counts', () => {
    const tree = ResourcePostListView({ posts: [SAMPLE_POST], totalCount: 1 });
    const texts = collectText(tree).join('');
    expect(texts).toContain('10'); // views
    expect(texts).toContain('5');  // likes
    expect(texts).toContain('3');  // comments
  });

  it('renders grade and subject tags', () => {
    const tree = ResourcePostListView({ posts: [SAMPLE_POST], totalCount: 1 });
    expect(hasText(tree, '4학년')).toBe(true);
    expect(hasText(tree, '국어')).toBe(true);
  });

  it('does not render pagination when single page', () => {
    const tree = ResourcePostListView({ posts: [SAMPLE_POST], totalCount: 5, postsPerPage: 10 });
    const nodes = flatten(tree);
    const paginationDiv = nodes.find(n => n.props?.className === 'pagination');
    expect(paginationDiv).toBeUndefined();
  });

  it('renders pagination when multiple pages', () => {
    const posts = Array.from({ length: 3 }, (_, i) => ({ ...SAMPLE_POST, id: `p${i}`, postNumber: i + 1 }));
    const tree = ResourcePostListView({ posts, totalCount: 25, postsPerPage: 10, currentPage: 1 });
    const nodes = flatten(tree);
    const paginationDiv = nodes.find(n => n.props?.className === 'pagination');
    expect(paginationDiv).toBeTruthy();
  });
});
