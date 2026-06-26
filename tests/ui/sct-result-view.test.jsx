import { describe, expect, it } from 'vitest';
import React from 'react';
import { SctResultView } from '../../src/ui/sct-result/SctResultView.jsx';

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

function findById(node, id) {
  return flatten(node).find((n) => n.props?.id === id);
}

describe('SctResultView', () => {
  it('renders with default props without error', () => {
    const tree = SctResultView({});
    expect(tree).toBeTruthy();
  });

  it('renders student name in title when titleText not provided', () => {
    const tree = SctResultView({ studentName: '김탐험' });
    expect(hasText(tree, '김탐험님의 생각 탐험수첩')).toBe(true);
  });

  it('uses titleText prop when provided', () => {
    const tree = SctResultView({ studentName: '김탐험', titleText: '커스텀 제목' });
    expect(hasText(tree, '커스텀 제목')).toBe(true);
    expect(hasText(tree, '김탐험님의')).toBe(false);
  });

  it('renders dateString in date label when dateLabelText not provided', () => {
    const tree = SctResultView({ dateString: '2026-06-26' });
    expect(hasText(tree, '탐험일: 2026-06-26')).toBe(true);
  });

  it('uses dateLabelText prop when provided', () => {
    const tree = SctResultView({ dateLabelText: '커스텀 날짜 라벨' });
    expect(hasText(tree, '커스텀 날짜 라벨')).toBe(true);
  });

  it('renders sct-reanalyze-btn', () => {
    const tree = SctResultView({});
    const btn = findById(tree, 'sct-reanalyze-btn');
    expect(btn).toBeTruthy();
  });

  it('renders summaryText', () => {
    const tree = SctResultView({ summaryText: '요약 메시지입니다' });
    expect(hasText(tree, '요약 메시지입니다')).toBe(true);
  });

  it('renders regions', () => {
    const regions = [
      { key: 'home', icon: '🏠', name: '집', statusIcon: '😊', statusText: '잘함' },
      { key: 'school', icon: '🏫', name: '학교', statusIcon: '😐', statusText: '보통' },
    ];
    const tree = SctResultView({ regions });
    const nodes = flatten(tree);
    const regionDivs = nodes.filter(n => n.props?.['data-region']);
    expect(regionDivs.length).toBe(2);
    expect(regionDivs[0].props['data-region']).toBe('home');
    expect(regionDivs[1].props['data-region']).toBe('school');
  });

  it('renders no region divs when regions is empty', () => {
    const tree = SctResultView({ regions: [] });
    const nodes = flatten(tree);
    const regionDivs = nodes.filter(n => n.props?.['data-region']);
    expect(regionDivs.length).toBe(0);
  });

  it('renders journal entries', () => {
    const journalEntries = [
      { key: 'j1', icon: '📝', name: '항목1', description: '설명1', content: '내용1', isTreasure: false },
      { key: 'j2', icon: '⭐', name: '항목2', description: '설명2', content: '내용2', isTreasure: true },
    ];
    const tree = SctResultView({ journalEntries });
    expect(hasText(tree, '항목1')).toBe(true);
    expect(hasText(tree, '항목2')).toBe(true);
    const nodes = flatten(tree);
    const treasureEntry = nodes.find(n => n.props?.id === 'journal-j2');
    expect(treasureEntry?.props?.className).toContain('journal-treasure');
  });

  it('renders strengths list', () => {
    const tree = SctResultView({ strengthsTitle: '나의 강점', strengths: ['강점A', '강점B'] });
    expect(hasText(tree, '나의 강점')).toBe(true);
    expect(hasText(tree, '강점A')).toBe(true);
    expect(hasText(tree, '강점B')).toBe(true);
  });

  it('renders suggestions list', () => {
    const tree = SctResultView({ questsTitle: '추천 미션', suggestions: ['미션1', '미션2', '미션3'] });
    expect(hasText(tree, '추천 미션')).toBe(true);
    expect(hasText(tree, '미션1')).toBe(true);
    expect(hasText(tree, '미션3')).toBe(true);
  });

  it('has data-test-id attribute when testId provided', () => {
    const tree = SctResultView({ testId: 'sct-abc123' });
    expect(tree.props['data-test-id']).toBe('sct-abc123');
  });

  it('renders reflection section with save button', () => {
    const tree = SctResultView({});
    const btn = flatten(tree).find(n => n.props?.id === 'save-sct-reflection');
    expect(btn).toBeTruthy();
  });
});
