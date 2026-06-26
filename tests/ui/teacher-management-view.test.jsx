import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { TeacherManagementView } from '../../src/ui/teacher-management/TeacherManagementView.jsx';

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

describe('TeacherManagementView', () => {
  it('renders access denied message when accessDenied=true', () => {
    const tree = TeacherManagementView({ accessDenied: true });
    expect(hasText(tree, '접근 권한이 없습니다')).toBe(true);
  });

  it('renders 교사 관리 heading', () => {
    const tree = TeacherManagementView({});
    expect(hasText(tree, '교사 관리')).toBe(true);
  });

  it('renders teacher search input', () => {
    const tree = TeacherManagementView({});
    const nodes = flatten(tree);
    const input = nodes.find(n => n.props?.id === 'teacher-search');
    expect(input).toBeTruthy();
  });

  it('renders four stat cards with correct IDs', () => {
    const tree = TeacherManagementView({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'school-count')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'recent-active-count')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'new-teacher-count')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'inactive-teacher-count')).toBe(true);
  });

  it('renders teacher table with tbody', () => {
    const tree = TeacherManagementView({});
    const nodes = flatten(tree);
    const tbody = nodes.find(n => n.props?.id === 'teacher-table-body');
    expect(tbody).toBeTruthy();
  });

  it('renders sortable table headers', () => {
    const tree = TeacherManagementView({});
    const nodes = flatten(tree);
    const sortableHeaders = nodes.filter(n => n.props?.['data-sort-key']);
    expect(sortableHeaders.length).toBeGreaterThan(0);
  });

  it('calls onSort when sortable header clicked', () => {
    const onSort = vi.fn();
    const tree = TeacherManagementView({ onSort });
    const nodes = flatten(tree);
    const nameHeader = nodes.find(n => n.props?.['data-sort-key'] === 'name');
    nameHeader.props.onClick();
    expect(onSort).toHaveBeenCalledWith('name');
  });

  it('renders teacher add modal', () => {
    const tree = TeacherManagementView({});
    const nodes = flatten(tree);
    const addModal = nodes.find(n => n.props?.id === 'teacher-add-modal');
    expect(addModal).toBeTruthy();
  });

  it('renders teacher edit modal', () => {
    const tree = TeacherManagementView({});
    const nodes = flatten(tree);
    const editModal = nodes.find(n => n.props?.id === 'teacher-edit-modal');
    expect(editModal).toBeTruthy();
  });

  it('calls onCloseAddModal when add modal close button clicked', () => {
    const onCloseAddModal = vi.fn();
    const tree = TeacherManagementView({ onCloseAddModal });
    const nodes = flatten(tree);
    const closeSpans = nodes.filter(n => n.type === 'span' && n.props?.className === 'close' && n.props?.onClick);
    expect(closeSpans.length).toBeGreaterThan(0);
    closeSpans[0].props.onClick();
    expect(onCloseAddModal).toHaveBeenCalled();
  });
});
