// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { TeacherStudentsView } from '../../src/ui/teacher-students/TeacherStudentsView.jsx';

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

const SAMPLE_STUDENT = {
  id: 's1',
  number: 1,
  name: '김민준',
  genderClass: 'male',
  genderLabel: '남',
  loading: false,
  emotion: null,
  lastDateLabel: '2026-06-20',
  totalCount: 3,
  tests: {},
  statusClass: 'status-normal',
  statusText: '성장중',
  statusTooltip: '정상',
  rowIndex: 0,
};

describe('TeacherStudentsView', () => {
  it('renders filter required message when needsFilter=true', () => {
    const tree = TeacherStudentsView({ needsFilter: true });
    expect(hasText(tree, '학교, 학년, 반을 선택해주세요')).toBe(true);
  });

  it('renders 학생 관리 heading', () => {
    const tree = TeacherStudentsView({});
    expect(hasText(tree, '학생 관리')).toBe(true);
  });

  it('renders student count in stat card', () => {
    const tree = TeacherStudentsView({ studentCount: 28 });
    expect(hasText(tree, '28')).toBe(true);
  });

  it('renders empty students state when no students', () => {
    const tree = TeacherStudentsView({ students: [] });
    expect(hasText(tree, '등록된 학생이 없습니다')).toBe(true);
  });

  it('renders student row with name', () => {
    const tree = TeacherStudentsView({ students: [SAMPLE_STUDENT] });
    expect(hasText(tree, '김민준')).toBe(true);
  });

  it('renders search input', () => {
    const tree = TeacherStudentsView({});
    const nodes = flatten(tree);
    const input = nodes.find(n => n.type === 'input' && n.props?.id === 'student-search');
    expect(input).toBeTruthy();
  });

  it('renders four stat cards with correct IDs', () => {
    const tree = TeacherStudentsView({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'active-count')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'attention-count')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'inactive-count')).toBe(true);
  });

  it('calls onShowBulkUpload when 학생 등록 button clicked', () => {
    const onShowBulkUpload = vi.fn();
    const tree = TeacherStudentsView({ onShowBulkUpload });
    const nodes = flatten(tree);
    const btn = nodes.find(n => n.type === 'button' && collectText(n).join('').includes('학생 등록'));
    btn.props.onClick();
    expect(onShowBulkUpload).toHaveBeenCalled();
  });
});
