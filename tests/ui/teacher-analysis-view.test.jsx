import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { TeacherAnalysisView } from '../../src/ui/teacher-analysis/TeacherAnalysisView.jsx';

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

describe('TeacherAnalysisView', () => {
  it('renders filter required message when needsFilter=true', () => {
    const tree = TeacherAnalysisView({ needsFilter: true });
    expect(hasText(tree, '학교, 학년, 반을 선택해주세요')).toBe(true);
  });

  it('renders analysis heading', () => {
    const tree = TeacherAnalysisView({});
    expect(hasText(tree, '감정 분석')).toBe(true);
  });

  it('renders 장기 트렌드 대시보드 section', () => {
    const tree = TeacherAnalysisView({});
    expect(hasText(tree, '장기 트렌드 대시보드')).toBe(true);
  });

  it('renders four chart canvases', () => {
    const tree = TeacherAnalysisView({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.type === 'canvas' && n.props?.id === 'positivity-trend-chart')).toBe(true);
    expect(nodes.some(n => n.type === 'canvas' && n.props?.id === 'risk-trend-chart')).toBe(true);
    expect(nodes.some(n => n.type === 'canvas' && n.props?.id === 'weekday-pattern-chart')).toBe(true);
    expect(nodes.some(n => n.type === 'canvas' && n.props?.id === 'emotion-distribution-chart')).toBe(true);
  });

  it('renders five pattern classification tabs', () => {
    const tree = TeacherAnalysisView({});
    const nodes = flatten(tree);
    const tabBtns = nodes.filter(n => n.type === 'button' && n.props?.['data-tab']);
    expect(tabBtns.length).toBe(5);
    const tabs = tabBtns.map(b => b.props['data-tab']);
    expect(tabs).toContain('at-risk');
    expect(tabs).toContain('stable');
    expect(tabs).toContain('normal');
  });

  it('calls onShowPatternTab when tab button clicked', () => {
    const onShowPatternTab = vi.fn();
    const tree = TeacherAnalysisView({ onShowPatternTab });
    const nodes = flatten(tree);
    const atRiskBtn = nodes.find(n => n.type === 'button' && n.props?.['data-tab'] === 'at-risk');
    atRiskBtn.props.onClick();
    expect(onShowPatternTab).toHaveBeenCalledWith('at-risk');
  });

  it('renders prev/next month buttons for emotion distribution', () => {
    const tree = TeacherAnalysisView({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'prev-emotion-month')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'next-emotion-month')).toBe(true);
  });

  it('calls onPrevMonth and onNextMonth when nav buttons clicked', () => {
    const onPrevMonth = vi.fn();
    const onNextMonth = vi.fn();
    const tree = TeacherAnalysisView({ onPrevMonth, onNextMonth });
    const nodes = flatten(tree);
    nodes.find(n => n.props?.id === 'prev-emotion-month').props.onClick();
    nodes.find(n => n.props?.id === 'next-emotion-month').props.onClick();
    expect(onPrevMonth).toHaveBeenCalled();
    expect(onNextMonth).toHaveBeenCalled();
  });

  it('renders AI activity recommendation section', () => {
    const tree = TeacherAnalysisView({});
    expect(hasText(tree, '맞춤형 활동 제안')).toBe(true);
  });

  it('calls onRegenerateAI when refresh button clicked', () => {
    const onRegenerateAI = vi.fn();
    const tree = TeacherAnalysisView({ onRegenerateAI });
    const nodes = flatten(tree);
    const refreshBtn = nodes.find(n => n.type === 'button' && n.props?.className === 'btn btn-refresh');
    refreshBtn.props.onClick();
    expect(onRegenerateAI).toHaveBeenCalled();
  });
});
