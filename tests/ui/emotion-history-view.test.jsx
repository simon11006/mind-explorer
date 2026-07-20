import { describe, expect, it } from 'vitest';
import React from 'react';
import { EmotionHistoryView, EmotionHistoryEmptyState } from '../../src/ui/emotion-history/EmotionHistoryView.jsx';
import { EmotionQuadrantChart } from '../../src/ui/emotion-history/EmotionQuadrantChart.jsx';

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

function containsComponent(node, component) {
  if (node == null) return false;
  if (Array.isArray(node)) return node.some((child) => containsComponent(child, component));
  if (typeof node !== 'object') return false;
  if (node.type === component) return true;
  return containsComponent(node.props?.children, component);
}

describe('EmotionHistoryView', () => {
  it('renders loading mode by default', () => {
    const tree = EmotionHistoryView({});
    expect(tree.props.className).toBe('emotion-history-react');
    expect(hasText(tree, 'bx-loader')).toBe(false); // icon class is in className, not text
  });

  it('renders loading text in loading mode', () => {
    const tree = EmotionHistoryView({ mode: 'loading', loadingText: '불러오는 중...' });
    expect(hasText(tree, '불러오는 중...')).toBe(true);
  });

  it('renders the quadrant chart in ready mode when chartHasData=true', () => {
    const tree = EmotionHistoryView({ mode: 'ready', chartHasData: true });
    expect(containsComponent(tree, EmotionQuadrantChart)).toBe(true);
  });

  it('renders placeholder when chartHasData=false in ready mode', () => {
    const labels = { chartEmptyMessage: '데이터 없음', flowChartTitle: '', calendarTitle: '', summaryTitle: '', aiAnalysisTitle: '', aiLoadingText: '' };
    const tree = EmotionHistoryView({ mode: 'ready', chartHasData: false, labels });
    expect(hasText(tree, '데이터 없음')).toBe(true);
    expect(containsComponent(tree, EmotionQuadrantChart)).toBe(false);
  });

  it('renders section titles in ready mode', () => {
    const labels = {
      flowChartTitle: '감정 흐름',
      calendarTitle: '감정 달력',
      summaryTitle: '감정 요약',
      aiAnalysisTitle: 'AI 분석',
      aiLoadingText: '분석 중',
      chartEmptyMessage: '',
    };
    const tree = EmotionHistoryView({ mode: 'ready', labels });
    expect(hasText(tree, '감정 흐름')).toBe(true);
    expect(hasText(tree, '감정 달력')).toBe(true);
    expect(hasText(tree, '감정 요약')).toBe(true);
    expect(hasText(tree, 'AI 분석')).toBe(true);
  });

  it('renders html via dangerouslySetInnerHTML in empty/error mode', () => {
    const tree = EmotionHistoryView({ mode: 'empty', html: '<p>빈 상태</p>' });
    expect(tree.props.dangerouslySetInnerHTML.__html).toBe('<p>빈 상태</p>');
  });

  it('renders html for unknown mode (fallback)', () => {
    const tree = EmotionHistoryView({ mode: 'error', html: '<p>오류 화면</p>' });
    expect(tree.props.dangerouslySetInnerHTML.__html).toBe('<p>오류 화면</p>');
  });
});

describe('EmotionHistoryEmptyState', () => {
  it('renders emotion-history-react container', () => {
    const tree = EmotionHistoryEmptyState({});
    expect(tree.props.className).toBe('emotion-history-react');
  });

  it('renders empty-emotions-main-container', () => {
    const tree = EmotionHistoryEmptyState({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.className === 'empty-emotions-main-container')).toBe(true);
  });

  it('renders 3 feature items (Stats, Cal, AI)', () => {
    const tree = EmotionHistoryEmptyState({});
    const nodes = flatten(tree);
    const featureItems = nodes.filter(n => n.props?.className === 'feature-item');
    expect(featureItems.length).toBe(3);
  });

  it('renders a button with onClick (no inline onclick)', () => {
    const tree = EmotionHistoryEmptyState({});
    const nodes = flatten(tree);
    const btn = nodes.find(n => n.type === 'button' && n.props?.className === 'btn empty-emotions-btn');
    expect(btn).toBeTruthy();
    expect(typeof btn.props.onClick).toBe('function');
  });
});
