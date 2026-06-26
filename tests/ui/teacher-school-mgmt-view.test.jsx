import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { TeacherSchoolMgmtView } from '../../src/ui/teacher-school-mgmt/TeacherSchoolMgmtView.jsx';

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

const SAMPLE_CARD = {
  school: '마음초등학교',
  teachers: 5,
  students: 120,
  grades: [3, 4, 5],
  classes: 8,
};

describe('TeacherSchoolMgmtView', () => {
  it('renders access denied message when accessDenied=true', () => {
    const tree = TeacherSchoolMgmtView({ accessDenied: true });
    expect(hasText(tree, '접근 권한이 없습니다')).toBe(true);
  });

  it('renders 학교/학급 관리 heading', () => {
    const tree = TeacherSchoolMgmtView({});
    expect(hasText(tree, '학교/학급 관리')).toBe(true);
  });

  it('renders loading state when schoolCards is empty', () => {
    const tree = TeacherSchoolMgmtView({ schoolCards: [] });
    expect(hasText(tree, '학교 정보를 불러오는 중')).toBe(true);
  });

  it('renders school card when schoolCards provided', () => {
    const tree = TeacherSchoolMgmtView({ schoolCards: [SAMPLE_CARD] });
    expect(hasText(tree, '마음초등학교')).toBe(true);
  });

  it('renders teacher and student counts in school card', () => {
    const tree = TeacherSchoolMgmtView({ schoolCards: [SAMPLE_CARD] });
    const texts = collectText(tree).join('');
    expect(texts).toContain('5');
    expect(texts).toContain('120');
  });

  it('renders grade badges in school card', () => {
    const tree = TeacherSchoolMgmtView({ schoolCards: [SAMPLE_CARD] });
    expect(hasText(tree, '3학년')).toBe(true);
    expect(hasText(tree, '4학년')).toBe(true);
  });

  it('renders three management tool cards', () => {
    const tree = TeacherSchoolMgmtView({});
    expect(hasText(tree, '교사 소속 변경')).toBe(true);
    expect(hasText(tree, '학생 소속 변경')).toBe(true);
    expect(hasText(tree, '학교명 변경')).toBe(true);
  });

  it('calls onOpenTeacherTransfer when 교사 이전 button clicked', () => {
    const onOpenTeacherTransfer = vi.fn();
    const tree = TeacherSchoolMgmtView({ onOpenTeacherTransfer });
    const nodes = flatten(tree);
    const btn = nodes.find(n => n.type === 'button' && collectText(n).join('').includes('교사 이전'));
    btn.props.onClick();
    expect(onOpenTeacherTransfer).toHaveBeenCalled();
  });

  it('calls onDeleteSchool when school delete button clicked', () => {
    const onDeleteSchool = vi.fn();
    const tree = TeacherSchoolMgmtView({ schoolCards: [SAMPLE_CARD], onDeleteSchool });
    const nodes = flatten(tree);
    const deleteBtn = nodes.find(n => n.type === 'button' && n.props?.title === '학교 전체 삭제');
    deleteBtn.props.onClick();
    expect(onDeleteSchool).toHaveBeenCalledWith('마음초등학교');
  });
});
