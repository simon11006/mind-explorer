import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { TeacherWorryBoardView, TeacherWorryBoardViewManaged } from '../../src/ui/teacher-worry-board/TeacherWorryBoardView.jsx';

vi.mock('../../src/ui/teacher-worry-board/useTeacherWorryBoardData.js', () => ({
  useTeacherWorryBoardData: vi.fn(() => ({
    loading: false,
    error: null,
    stats: { total: 5, unanswered: 2, solved: 3, comments: 10 },
    refetch: vi.fn(),
  })),
}));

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

describe('TeacherWorryBoardView (shell)', () => {
  it('renders needsFilter message when needsFilter=true', () => {
    const tree = TeacherWorryBoardView({ needsFilter: true });
    expect(hasText(tree, '학교, 학년, 반을 선택해주세요')).toBe(true);
  });

  it('renders 교사용 heading when not admin', () => {
    const tree = TeacherWorryBoardView({ isAdminMode: false });
    expect(hasText(tree, '교사용')).toBe(true);
  });

  it('renders 관리자용 heading when admin', () => {
    const tree = TeacherWorryBoardView({ isAdminMode: true });
    expect(hasText(tree, '관리자용')).toBe(true);
  });

  it('renders stat cards', () => {
    const tree = TeacherWorryBoardView({});
    const nodes = flatten(tree);
    const cardValues = nodes.filter(n => n.props?.id === 'total-posts' ||
      n.props?.id === 'unanswered-posts' || n.props?.id === 'solved-posts' ||
      n.props?.id === 'total-comments');
    expect(cardValues.length).toBe(4);
  });
});

