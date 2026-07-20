import { describe, expect, it, vi } from 'vitest';
import React from 'react';

// TestHistorySkeleton -> KfdHistoryCard.jsx는 app-classic.js가 export하는 실제 AppState
// 싱글턴을 직접 import한다. 이 테스트는 node 환경(window 없음)이라 실제 app-classic.js를
// 로드하면 top-level window.* 대입에서 즉시 터진다 — legacy-globals.test.js와 동일한
// 패턴으로 모킹한다.
vi.mock('../../src/app/app-classic.js', () => ({
  AppState: { currentUser: null },
}));

import { TestHistorySkeleton } from '../../src/ui/test-history-skeleton/TestHistorySkeleton.jsx';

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

describe('TestHistorySkeleton', () => {
  it('renders with default props', () => {
    const tree = TestHistorySkeleton({});
    expect(tree).toBeTruthy();
    expect(hasText(tree, '나의 검사 기록')).toBe(true);
  });

  it('renders custom myTestRecordsLabel', () => {
    const tree = TestHistorySkeleton({ myTestRecordsLabel: '내 검사 목록' });
    expect(hasText(tree, '내 검사 목록')).toBe(true);
  });

  it('renders all four test type summary sections', () => {
    const tree = TestHistorySkeleton({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'sct-total-count')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'htp-total-count')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'personality-total-count')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'relationship-total-count')).toBe(true);
  });

  it('renders all four history container divs', () => {
    const tree = TestHistorySkeleton({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'sct-history')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'htp-history')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'personality-history')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'relationship-history')).toBe(true);
  });

  it('renders six test types in three two-column rows', () => {
    const nodes = flatten(TestHistorySkeleton({}));
    const rows = nodes.filter((node) => node.props?.className === 'two-column-test-content');

    expect(rows).toHaveLength(3);
    ['sct-history', 'htp-history', 'pitr-history', 'kfd-history', 'personality-history', 'relationship-history']
      .forEach((id) => expect(nodes.some((node) => node.props?.id === id)).toBe(true));
  });

  it('renders all six summary cards including KFD', () => {
    const nodes = flatten(TestHistorySkeleton({}));
    ['sct', 'htp', 'pitr', 'kfd', 'personality', 'relationship']
      .forEach((id) => expect(nodes.some((node) => node.props?.id === `${id}-total-count`)).toBe(true));
  });

  it('renders default SCT section title', () => {
    const tree = TestHistorySkeleton({});
    expect(hasText(tree, '생각 탐험수첩')).toBe(true);
  });

  it('renders custom SCT section title', () => {
    const tree = TestHistorySkeleton({ sct: { summaryTitle: '커스텀SCT', loading: '로딩...' } });
    expect(hasText(tree, '커스텀SCT')).toBe(true);
  });

  it('renders loading text in each section', () => {
    const tree = TestHistorySkeleton({});
    expect(hasText(tree, '생각 탐험수첩 검사 기록을 불러오는 중')).toBe(true);
    expect(hasText(tree, '마음 그림여행 검사 기록을 불러오는 중')).toBe(true);
    expect(hasText(tree, '성격돋보기 검사 기록을 불러오는 중')).toBe(true);
    expect(hasText(tree, '교우관계지도 검사 기록을 불러오는 중')).toBe(true);
  });

  it('uses itemsCountSuffix in count display', () => {
    const tree = TestHistorySkeleton({ itemsCountSuffix: '건' });
    expect(hasText(tree, '0건')).toBe(true);
  });
});
