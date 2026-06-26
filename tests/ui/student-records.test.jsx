import { describe, expect, it, vi } from 'vitest';
import React from 'react';

vi.mock('../../src/ui/student-records/useStudentRecordsData.js', () => ({
  useStudentRecordsData: vi.fn(() => ({ loading: false, error: '', data: null, refetch: vi.fn() })),
}));

import { StudentRecords } from '../../src/ui/student-records/StudentRecords.jsx';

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

describe('StudentRecords', () => {
  it('renders loading state', () => {
    const tree = StudentRecords({ loading: true });
    expect(hasText(tree, '내 기록을 불러오는 중')).toBe(true);
    expect(tree.props.className).toContain('sr-root--loading');
  });

  it('renders error state', () => {
    const tree = StudentRecords({ error: '테스트 오류 메시지' });
    expect(hasText(tree, '테스트 오류 메시지')).toBe(true);
    expect(tree.props.className).toContain('sr-root--error');
  });

  it('renders normal state with empty data', () => {
    const emptyData = { emotions: [], tests: { sct: [], htp: [], personality: [], relationship: [], worry: [] }, learningProgress: [] };
    const tree = StudentRecords({ data: emptyData });
    expect(hasText(tree, '내 기록 요약')).toBe(true);
    expect(hasText(tree, '감정 기록')).toBe(true);
    expect(hasText(tree, '완료한 검사')).toBe(true);
  });

  it('renders correct emotion count from data', () => {
    const data = {
      emotions: [{ emotion: '행복', date: '2026-01-01' }, { emotion: '슬픔', date: '2026-01-02' }],
      tests: { sct: [], htp: [], personality: [], relationship: [], worry: [] },
      learningProgress: [],
    };
    const tree = StudentRecords({ data });
    expect(hasText(tree, '2개')).toBe(true); // emotionCount
  });

  it('shows latest emotion in hint', () => {
    const data = {
      emotions: [{ emotion: '기쁨', date: '2026-06-01' }, { emotion: '행복', date: '2026-06-26' }],
      tests: { sct: [], htp: [], personality: [], relationship: [], worry: [] },
      learningProgress: [],
    };
    const tree = StudentRecords({ data });
    expect(hasText(tree, '행복')).toBe(true);
  });

  it('renders React island badge', () => {
    const emptyData = { emotions: [], tests: { sct: [], htp: [], personality: [], relationship: [], worry: [] }, learningProgress: [] };
    const tree = StudentRecords({ data: emptyData });
    const nodes = flatten(tree);
    const badge = nodes.find(n => n.props?.className === 'sr-badge');
    expect(badge).toBeTruthy();
  });

  it('shows no emotion hint when no emotions', () => {
    const data = {
      emotions: [],
      tests: { sct: [], htp: [], personality: [], relationship: [], worry: [] },
      learningProgress: [],
    };
    const tree = StudentRecords({ data });
    expect(hasText(tree, '아직 감정 기록이 없어요')).toBe(true);
  });
});
