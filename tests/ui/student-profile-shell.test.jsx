import { describe, expect, it, vi } from 'vitest';
import React from 'react';

// Mock useAppState before importing the component
vi.mock('../../src/app/AppStateContext.jsx', () => ({
  useAppState: vi.fn(() => ({
    currentUser: null,
    currentScreen: 'login-screen',
    previousScreen: null,
    currentModule: null,
    userType: null,
    isAuthenticated: false,
  })),
}));

// Mock useActivityStats — test calls component as plain function, not via React.render
vi.mock('../../src/ui/student-profile/useActivityStats.js', () => ({
  useActivityStats: vi.fn(() => ({
    loading: false,
    counts: { emotionCount: 0, sctCount: 0, htpCount: 0, postCount: 0, personalityCount: 0, friendshipCount: 0 },
  })),
}));

import { StudentProfileShell } from '../../src/ui/student-profile/StudentProfileShell.jsx';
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

function findById(node, id) {
  return flatten(node).find((n) => n.props?.id === id);
}

describe('StudentProfileShell', () => {
  it('renders tab buttons for all four tabs', () => {
    const tree = StudentProfileShell({});
    const buttons = flatten(tree).filter((n) => n.type === 'button' && n.props?.['data-tab']);
    const tabIds = buttons.map((b) => b.props['data-tab']);
    expect(tabIds).toContain('emotion-history');
    expect(tabIds).toContain('test-history');
    expect(tabIds).toContain('badges-collection');
    expect(tabIds).toContain('settings');
  });

  it('renders with empty user info when no currentUser', () => {
    useAppState.mockReturnValue({ currentUser: null });
    const tree = StudentProfileShell({});
    const school = findById(tree, 'user-school');
    expect(school?.props?.children ?? '').toBe('');
  });

  it('renders school from currentUser', () => {
    useAppState.mockReturnValue({
      currentUser: { school: '마음초등학교', grade: '3', class: '2', number: '7', name: '김탐험' },
    });
    const tree = StudentProfileShell({});
    const school = findById(tree, 'user-school');
    expect(school?.props?.children).toBe('마음초등학교');
  });

  it('renders grade-class from currentUser', () => {
    useAppState.mockReturnValue({
      currentUser: { school: '마음초등학교', grade: '4', class: '1', number: '3', name: '박탐험' },
    });
    const tree = StudentProfileShell({});
    const gradeClass = findById(tree, 'user-grade-class');
    expect(gradeClass?.props?.children).toBe('4학년 1반');
  });

  it('renders student number from currentUser', () => {
    useAppState.mockReturnValue({
      currentUser: { school: '마음초등학교', grade: '4', class: '1', number: '3', name: '박탐험' },
    });
    const tree = StudentProfileShell({});
    const studentNumber = findById(tree, 'user-number');
    expect(studentNumber?.props?.children).toBe('3번');
  });

  it('renders name from currentUser', () => {
    useAppState.mockReturnValue({
      currentUser: { school: '마음초등학교', grade: '5', class: '3', number: '12', name: '이탐험' },
    });
    const tree = StudentProfileShell({});
    const nameEl = findById(tree, 'user-name-display');
    expect(nameEl?.props?.children).toBe('이탐험');
  });

  it('renders student info header text when grade is present', () => {
    useAppState.mockReturnValue({
      currentUser: { grade: '6', class: '2', number: '5', name: '최탐험' },
    });
    const tree = StudentProfileShell({});
    expect(hasText(tree, '6학년 2반 5번 학생')).toBe(true);
  });

  it('renders edit/save/cancel name buttons with data-action attributes', () => {
    useAppState.mockReturnValue({ currentUser: { name: '홍길동', grade: '3', class: '1', number: '1' } });
    const tree = StudentProfileShell({});
    const editBtn = findById(tree, 'edit-name-btn');
    const saveBtn = findById(tree, 'save-name-btn');
    const cancelBtn = findById(tree, 'cancel-name-btn');
    expect(editBtn?.props?.['data-action']).toBe('edit-user-name');
    expect(saveBtn?.props?.['data-action']).toBe('save-user-name');
    expect(cancelBtn?.props?.['data-action']).toBe('cancel-edit-name');
  });

  it('renders profile back button', () => {
    useAppState.mockReturnValue({ currentUser: null });
    const tree = StudentProfileShell({});
    const backBtn = findById(tree, 'profile-back-btn');
    expect(backBtn).toBeTruthy();
  });
});
