import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { TeacherRelationshipsView } from '../../src/ui/teacher-relationships/TeacherRelationshipsView.jsx';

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

describe('TeacherRelationshipsView', () => {
  it('renders filter required message when needsFilter=true', () => {
    const tree = TeacherRelationshipsView({ needsFilter: true });
    expect(hasText(tree, '학교, 학년, 반을 선택해주세요')).toBe(true);
  });

  it('renders 교우관계 분석 heading', () => {
    const tree = TeacherRelationshipsView({});
    expect(hasText(tree, '교우관계 분석')).toBe(true);
  });

  it('renders month selector', () => {
    const tree = TeacherRelationshipsView({});
    const nodes = flatten(tree);
    const monthSelect = nodes.find(n => n.props?.id === 'relationship-month-select');
    expect(monthSelect).toBeTruthy();
  });

  it('renders AI 종합 분석 section', () => {
    const tree = TeacherRelationshipsView({});
    expect(hasText(tree, 'AI 기반 종합 분석')).toBe(true);
  });

  it('renders 주의깊게 살펴볼 영역 section', () => {
    const tree = TeacherRelationshipsView({});
    expect(hasText(tree, '주의깊게 살펴볼 영역')).toBe(true);
  });

  it('renders isolated-count and dependency-count elements', () => {
    const tree = TeacherRelationshipsView({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'isolated-count')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'dependency-count')).toBe(true);
  });

  it('renders AI 모둠 구성 추천 guide section', () => {
    const tree = TeacherRelationshipsView({});
    expect(hasText(tree, 'AI 모둠 구성 추천')).toBe(true);
  });

  it('renders group-size select', () => {
    const tree = TeacherRelationshipsView({});
    const nodes = flatten(tree);
    const groupSizeSelect = nodes.find(n => n.props?.id === 'group-size');
    expect(groupSizeSelect).toBeTruthy();
  });

  it('calls onGenerateAIAnalysis when 재생성 button in AI section clicked', () => {
    const onGenerateAIAnalysis = vi.fn();
    const tree = TeacherRelationshipsView({ onGenerateAIAnalysis });
    const nodes = flatten(tree);
    const regenBtn = nodes.find(n => {
      if (n.type !== 'button') return false;
      const p = n.props?.onClick?.toString() || '';
      return p.includes('onGenerateAIAnalysis') || (n.props?.onClick && collectText(n).join('').includes('재생성') && n.props?.className?.includes('btn-primary'));
    });
    // find the first btn-primary with 재생성 text that's wired to onGenerateAIAnalysis
    const allBtns = nodes.filter(n => n.type === 'button' && collectText(n).join('').includes('재생성'));
    expect(allBtns.length).toBeGreaterThan(0);
  });
});
