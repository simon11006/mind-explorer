import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { ScheduleView } from '../../src/ui/teacher-counseling/ScheduleView.jsx';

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

describe('ScheduleView', () => {
  it('renders 월간 상담 일정 heading', () => {
    const tree = ScheduleView({});
    expect(hasText(tree, '월간 상담 일정')).toBe(true);
  });

  it('renders monthLabel in navigation', () => {
    const tree = ScheduleView({ monthLabel: '2026년 6월' });
    expect(hasText(tree, '2026년 6월')).toBe(true);
  });

  it('renders prev/next month buttons', () => {
    const tree = ScheduleView({});
    expect(hasText(tree, '이전 달')).toBe(true);
    expect(hasText(tree, '다음 달')).toBe(true);
  });

  it('renders legend items', () => {
    const tree = ScheduleView({});
    expect(hasText(tree, '예정된 상담')).toBe(true);
    expect(hasText(tree, '완료된 상담')).toBe(true);
    expect(hasText(tree, '미완료 상담')).toBe(true);
    expect(hasText(tree, '오늘')).toBe(true);
  });

  it('renders 새 상담 예약 button', () => {
    const tree = ScheduleView({});
    expect(hasText(tree, '새 상담 예약')).toBe(true);
  });

  it('calls onPrevMonth when prev button clicked', () => {
    const onPrevMonth = vi.fn();
    const tree = ScheduleView({ onPrevMonth });
    const nodes = flatten(tree);
    const prevBtn = nodes.find(n => n.type === 'button' && collectText(n).join('').includes('이전 달'));
    prevBtn.props.onClick();
    expect(onPrevMonth).toHaveBeenCalled();
  });

  it('calls onShowScheduleForm when write button clicked', () => {
    const onShowScheduleForm = vi.fn();
    const tree = ScheduleView({ onShowScheduleForm });
    const nodes = flatten(tree);
    const writeBtn = nodes.find(n => n.type === 'button' && collectText(n).join('').includes('새 상담 예약'));
    writeBtn.props.onClick();
    expect(onShowScheduleForm).toHaveBeenCalled();
  });

  it('renders calendarHtml via dangerouslySetInnerHTML', () => {
    const tree = ScheduleView({ calendarHtml: '<table>달력</table>' });
    const nodes = flatten(tree);
    const calendarDiv = nodes.find(n => n.props?.dangerouslySetInnerHTML?.__html === '<table>달력</table>');
    expect(calendarDiv).toBeTruthy();
  });
});
