import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { TeacherCounselingView } from '../../src/ui/teacher-counseling/TeacherCounselingView.jsx';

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

describe('TeacherCounselingView', () => {
  it('renders with default props', () => {
    const tree = TeacherCounselingView({});
    expect(tree).toBeTruthy();
    expect(hasText(tree, '상담 관리')).toBe(true);
  });

  it('renders stat values passed as props', () => {
    const tree = TeacherCounselingView({ newRequestsCount: 3, todayScheduleCount: 2, monthlyCount: 15 });
    const texts = collectText(tree).join('');
    expect(texts).toContain('3');
    expect(texts).toContain('2');
    expect(texts).toContain('15');
  });

  it('renders three tab buttons', () => {
    const tree = TeacherCounselingView({});
    const nodes = flatten(tree);
    const tabButtons = nodes.filter(n => n.type === 'button' && n.props?.['data-view']);
    expect(tabButtons.length).toBe(3);
    const views = tabButtons.map(b => b.props['data-view']);
    expect(views).toContain('requests');
    expect(views).toContain('schedule');
    expect(views).toContain('records');
  });

  it('renders badge on requests tab when newRequestsCount > 0', () => {
    const tree = TeacherCounselingView({ newRequestsCount: 7 });
    const nodes = flatten(tree);
    const badges = nodes.filter(n => n.props?.className === 'badge');
    expect(badges.length).toBeGreaterThan(0);
  });

  it('does not render badge when newRequestsCount is 0', () => {
    const tree = TeacherCounselingView({ newRequestsCount: 0 });
    const nodes = flatten(tree);
    const badges = nodes.filter(n => n.props?.className === 'badge');
    expect(badges.length).toBe(0);
  });

  it('calls onSwitchView when tab button clicked', () => {
    const onSwitchView = vi.fn();
    const tree = TeacherCounselingView({ onSwitchView });
    const nodes = flatten(tree);
    const scheduleBtn = nodes.find(n => n.type === 'button' && n.props?.['data-view'] === 'schedule');
    scheduleBtn.props.onClick();
    expect(onSwitchView).toHaveBeenCalledWith('schedule');
  });

  it('renders counseling-content container', () => {
    const tree = TeacherCounselingView({});
    const nodes = flatten(tree);
    const container = nodes.find(n => n.props?.id === 'counseling-content');
    expect(container).toBeTruthy();
  });
});
