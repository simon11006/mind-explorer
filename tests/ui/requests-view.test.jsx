import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { RequestsView } from '../../src/ui/teacher-counseling/RequestsView.jsx';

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

const SAMPLE_REQUEST = {
  id: 'req-1',
  urgencyClass: 'urgent',
  urgencyText: '긴급',
  avatarBg: '#e74c3c',
  avatarIcon: '😰',
  studentNumber: 5,
  displayName: '박지수',
  timeAgo: '1시간 전',
  topic: '교우 관계',
  emotion: '슬픔',
  emotionIcon: '😢',
  intensity: 4,
  reason: '친구와 다퉜어요',
  actualDate: '2026-06-26',
};

describe('RequestsView', () => {
  it('renders empty state when no requests', () => {
    const tree = RequestsView({ requests: [] });
    expect(hasText(tree, '새로운 상담 요청이 없어요')).toBe(true);
  });

  it('renders request count when requests exist', () => {
    const tree = RequestsView({ requests: [SAMPLE_REQUEST] });
    expect(hasText(tree, '1건')).toBe(true);
  });

  it('renders student name in request card', () => {
    const tree = RequestsView({ requests: [SAMPLE_REQUEST] });
    expect(hasText(tree, '박지수')).toBe(true);
  });

  it('renders request topic', () => {
    const tree = RequestsView({ requests: [SAMPLE_REQUEST] });
    expect(hasText(tree, '교우 관계')).toBe(true);
  });

  it('renders request reason', () => {
    const tree = RequestsView({ requests: [SAMPLE_REQUEST] });
    expect(hasText(tree, '친구와 다퉜어요')).toBe(true);
  });

  it('calls onDelete when delete button clicked', () => {
    const onDelete = vi.fn();
    const tree = RequestsView({ requests: [SAMPLE_REQUEST], onDelete });
    const nodes = flatten(tree);
    const deleteBtn = nodes.find(n => n.type === 'button' && n.props?.title === '삭제');
    deleteBtn.props.onClick();
    expect(onDelete).toHaveBeenCalledWith('req-1');
  });

  it('calls onSchedule when 일정잡기 button clicked', () => {
    const onSchedule = vi.fn();
    const tree = RequestsView({ requests: [SAMPLE_REQUEST], onSchedule });
    const nodes = flatten(tree);
    const scheduleBtn = nodes.find(n => n.type === 'button' && collectText(n).join('').includes('일정잡기'));
    scheduleBtn.props.onClick();
    expect(onSchedule).toHaveBeenCalledWith('req-1');
  });

  it('renders refresh and new schedule buttons', () => {
    const tree = RequestsView({ requests: [SAMPLE_REQUEST] });
    expect(hasText(tree, '새로고침')).toBe(true);
    expect(hasText(tree, '새 상담 예약')).toBe(true);
  });
});
