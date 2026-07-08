import { describe, expect, it, vi } from 'vitest';

vi.mock('react', async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useEffect: () => {},
  };
});

vi.mock('../../src/app/AppStateContext.jsx', () => ({
  useAppState: vi.fn(() => ({ currentUser: null })),
}));

// StudentDashboardShell의 kfd 카드 핸들러는 app-classic.js가 export하는 실제 AppState
// 싱글턴을 직접 import한다. 이 테스트는 node 환경(window 없음)이라 실제 app-classic.js를
// 로드하면 top-level window.* 대입에서 즉시 터진다 — legacy-globals.test.js와 동일한
// 패턴으로 모킹한다.
vi.mock('../../src/app/app-classic.js', () => ({
  AppState: { currentScreen: 'student-dashboard', previousScreen: null, currentModule: null, currentUser: null },
}));

import React from 'react';
import { StudentDashboardShell } from '../../src/ui/student-shell/StudentDashboardShell.jsx';
import { useAppState } from '../../src/app/AppStateContext.jsx';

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

function findById(node, id) {
  return flatten(node).find((n) => n.props?.id === id);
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

describe('StudentDashboardShell', () => {
  it('greets with default name when no currentUser', () => {
    useAppState.mockReturnValue({ currentUser: null });
    const tree = StudentDashboardShell({});
    const greeting = findById(tree, 'dashboard-greeting');
    expect(greeting?.props?.children).toContain('학생');
  });

  it('greets with student name from currentUser', () => {
    useAppState.mockReturnValue({
      currentUser: { name: '김탐험', grade: '4', class: '2', number: '9' },
    });
    const tree = StudentDashboardShell({});
    const greeting = findById(tree, 'dashboard-greeting');
    expect(greeting?.props?.children).toContain('김탐험');
  });

  it('renders student-info with grade/class/number', () => {
    useAppState.mockReturnValue({
      currentUser: { name: '박탐험', grade: '3', class: '1', number: '5' },
    });
    const tree = StudentDashboardShell({});
    const info = findById(tree, 'student-info');
    expect(info?.props?.children).toContain('3학년');
    expect(info?.props?.children).toContain('1반');
    expect(info?.props?.children).toContain('5번');
  });

  it('renders profile and logout buttons', () => {
    useAppState.mockReturnValue({ currentUser: null });
    const tree = StudentDashboardShell({});
    expect(findById(tree, 'student-profile-btn')).toBeTruthy();
    expect(findById(tree, 'student-dashboard-logout-btn')).toBeTruthy();
  });

  it('renders a modules grid with data-react-rendered', () => {
    useAppState.mockReturnValue({ currentUser: null });
    const tree = StudentDashboardShell({});
    const grid = flatten(tree).find((n) => n.props?.['data-react-rendered'] === 'true');
    expect(grid).toBeTruthy();
  });
});
