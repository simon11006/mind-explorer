import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { TeacherResourceShareView } from '../../src/ui/teacher-resource-share/TeacherResourceShareView.jsx';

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

describe('TeacherResourceShareView', () => {
  it('renders page title', () => {
    const tree = TeacherResourceShareView({});
    expect(hasText(tree, '수업 아이디어 공유터')).toBe(true);
  });

  it('renders three filter selects', () => {
    const tree = TeacherResourceShareView({});
    const nodes = flatten(tree);
    const selects = nodes.filter(n => n.type === 'select');
    expect(selects.length).toBeGreaterThanOrEqual(3);
    const ids = selects.map(s => s.props.id);
    expect(ids).toContain('grade-filter');
    expect(ids).toContain('subject-filter');
    expect(ids).toContain('module-filter');
  });

  it('renders search input', () => {
    const tree = TeacherResourceShareView({});
    const nodes = flatten(tree);
    const searchInput = nodes.find(n => n.type === 'input' && n.props?.id === 'search-filter');
    expect(searchInput).toBeTruthy();
  });

  it('renders search and reset and write buttons', () => {
    const tree = TeacherResourceShareView({});
    const nodes = flatten(tree);
    const buttons = nodes.filter(n => n.type === 'button');
    const texts = buttons.map(b => collectText(b).join(''));
    expect(texts.some(t => t.includes('검색'))).toBe(true);
    expect(texts.some(t => t.includes('필터 초기화'))).toBe(true);
    expect(texts.some(t => t.includes('글쓰기'))).toBe(true);
  });

  it('calls onApplySearch when search button clicked', () => {
    const onApplySearch = vi.fn();
    const tree = TeacherResourceShareView({ onApplySearch });
    const nodes = flatten(tree);
    const searchBtn = nodes.find(n => n.type === 'button' && collectText(n).join('').includes('검색'));
    searchBtn.props.onClick();
    expect(onApplySearch).toHaveBeenCalled();
  });

  it('calls onResetFilters when reset button clicked', () => {
    const onResetFilters = vi.fn();
    const tree = TeacherResourceShareView({ onResetFilters });
    const nodes = flatten(tree);
    const resetBtn = nodes.find(n => n.type === 'button' && collectText(n).join('').includes('필터 초기화'));
    resetBtn.props.onClick();
    expect(onResetFilters).toHaveBeenCalled();
  });

  it('calls onShowResourceWrite when write button clicked', () => {
    const onShowResourceWrite = vi.fn();
    const tree = TeacherResourceShareView({ onShowResourceWrite });
    const nodes = flatten(tree);
    const writeBtn = nodes.find(n => n.type === 'button' && collectText(n).join('').includes('글쓰기'));
    writeBtn.props.onClick();
    expect(onShowResourceWrite).toHaveBeenCalled();
  });

  it('renders resource-content container', () => {
    const tree = TeacherResourceShareView({});
    const nodes = flatten(tree);
    const container = nodes.find(n => n.props?.id === 'resource-content');
    expect(container).toBeTruthy();
  });

  it('renders loading text initially in resource-content', () => {
    const tree = TeacherResourceShareView({});
    expect(hasText(tree, '수업 아이디어를 불러오는 중')).toBe(true);
  });
});
