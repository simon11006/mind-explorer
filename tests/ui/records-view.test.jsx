import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { RecordsView } from '../../src/ui/teacher-counseling/RecordsView.jsx';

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

const SAMPLE_RECORD = {
  id: 'rec-1',
  statusClass: 'resolved',
  avatarBg: '#3498db',
  avatarIcon: '😊',
  studentNumber: 3,
  displayName: '이수진',
  dateLabel: '2026-06-20',
  time: '14:00',
  topicIcon: '💬',
  topic: '교우 관계',
  result: 'resolved',
  resultIcon: '✅',
  resultText: '문제 해결됨',
  summary: '친구와 화해했어요',
  followUpNeeded: false,
};

describe('RecordsView', () => {
  it('renders empty state when no records', () => {
    const tree = RecordsView({ records: [], monthName: '6월' });
    expect(hasText(tree, '해당 조건의 상담 기록이 없어요')).toBe(true);
  });

  it('renders month name in header', () => {
    const tree = RecordsView({ records: [], monthName: '2026년 6월' });
    expect(hasText(tree, '2026년 6월')).toBe(true);
  });

  it('renders record count in header when records exist', () => {
    const tree = RecordsView({ records: [SAMPLE_RECORD], monthName: '6월' });
    expect(hasText(tree, '1건')).toBe(true);
  });

  it('renders student name in record card', () => {
    const tree = RecordsView({ records: [SAMPLE_RECORD] });
    expect(hasText(tree, '이수진')).toBe(true);
  });

  it('renders record topic', () => {
    const tree = RecordsView({ records: [SAMPLE_RECORD] });
    expect(hasText(tree, '교우 관계')).toBe(true);
  });

  it('renders record summary text', () => {
    const tree = RecordsView({ records: [SAMPLE_RECORD] });
    expect(hasText(tree, '친구와 화해했어요')).toBe(true);
  });

  it('renders prev/next month nav buttons', () => {
    const tree = RecordsView({ records: [] });
    const nodes = flatten(tree);
    const navBtns = nodes.filter(n => n.type === 'button' && n.props?.className === 'nav-btn');
    expect(navBtns.length).toBe(2);
  });

  it('renders filter select with options', () => {
    const tree = RecordsView({ records: [] });
    const nodes = flatten(tree);
    const select = nodes.find(n => n.type === 'select');
    expect(select).toBeTruthy();
  });

  it('calls onView when 상세보기 button clicked', () => {
    const onView = vi.fn();
    const tree = RecordsView({ records: [SAMPLE_RECORD], onView });
    const nodes = flatten(tree);
    const viewBtn = nodes.find(n => n.type === 'button' && n.props?.title === '상세보기');
    viewBtn.props.onClick();
    expect(onView).toHaveBeenCalledWith('rec-1');
  });
});
