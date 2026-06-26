import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { EmotionGrid } from '../../src/ui/emotion-grid/EmotionGrid.jsx';
import { DrawingTestScreen } from '../../src/ui/drawing-test/DrawingTestScreen.jsx';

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

const SAMPLE_EMOTIONS = [
  { name: '행복', icon: '😊', color: '#FFD700', category: 'positive' },
  { name: '슬픔', icon: '😢', color: '#4169E1', category: 'negative' },
];

const SAMPLE_CONFIG = {
  emoji: '🎨',
  title: '마음 그림여행',
  introLead: '<p>그림을 그려보세요</p>',
  introGuide: ['<strong>집</strong>을 그려주세요', '<strong>나무</strong>를 그려주세요'],
  stepTitle: '그림 그리기',
  questionsTitle: '질문에 답하기',
  completeLead: '<p>수고했어요!</p>',
};

describe('EmotionGrid', () => {
  it('renders empty grid when no emotions', () => {
    const tree = EmotionGrid({ emotions: [] });
    expect(tree).toBeTruthy();
  });

  it('renders flat buttons when useFamilies=false', () => {
    const tree = EmotionGrid({ emotions: SAMPLE_EMOTIONS, useFamilies: false });
    const nodes = flatten(tree);
    const buttons = nodes.filter(n => n.type === 'button' && n.props?.['data-emotion']);
    expect(buttons.length).toBe(2);
  });

  it('renders emotion names', () => {
    const tree = EmotionGrid({ emotions: SAMPLE_EMOTIONS, useFamilies: false });
    expect(hasText(tree, '행복')).toBe(true);
    expect(hasText(tree, '슬픔')).toBe(true);
  });

  it('calls onSelect when emotion button clicked', () => {
    const onSelect = vi.fn();
    const tree = EmotionGrid({ emotions: SAMPLE_EMOTIONS, useFamilies: false, onSelect });
    const nodes = flatten(tree);
    const happyBtn = nodes.find(n => n.props?.['data-emotion'] === '행복');
    happyBtn.props.onClick();
    expect(onSelect).toHaveBeenCalledWith('행복');
  });

  it('uses getName to render translated names', () => {
    const getName = (name) => name === '행복' ? 'Happy' : name;
    const tree = EmotionGrid({ emotions: SAMPLE_EMOTIONS, useFamilies: false, getName });
    expect(hasText(tree, 'Happy')).toBe(true);
  });

  it('renders family panels when useFamilies=true and emotions have family', () => {
    const familyEmotions = [
      { name: '기쁨', icon: '😊', color: '#FFD700', category: 'positive', family: '행복' },
      { name: '설렘', icon: '🥰', color: '#FF69B4', category: 'positive', family: '행복' },
    ];
    const tree = EmotionGrid({ emotions: familyEmotions, useFamilies: true });
    const nodes = flatten(tree);
    const familyPanels = nodes.filter(n => n.props?.['data-family']);
    expect(familyPanels.length).toBeGreaterThan(0);
  });
});

describe('DrawingTestScreen', () => {
  it('renders null when no view', () => {
    const tree = DrawingTestScreen({});
    expect(tree).toBeNull();
  });

  it('renders intro view', () => {
    const tree = DrawingTestScreen({ view: 'intro', config: SAMPLE_CONFIG });
    expect(hasText(tree, '마음 그림여행')).toBe(true);
    expect(hasText(tree, '탐험 시작하기')).toBe(true);
  });

  it('renders intro guide list items', () => {
    const tree = DrawingTestScreen({ view: 'intro', config: SAMPLE_CONFIG });
    const nodes = flatten(tree);
    const guideItems = nodes.filter(n => n.type === 'li' && n.props?.dangerouslySetInnerHTML);
    expect(guideItems.length).toBe(2);
  });

  it('renders drawing view with canvas', () => {
    const tree = DrawingTestScreen({ view: 'drawing', config: SAMPLE_CONFIG, penColors: ['#000', '#f00'] });
    const nodes = flatten(tree);
    const canvas = nodes.find(n => n.type === 'canvas' && n.props?.id === 'dtest-canvas');
    expect(canvas).toBeTruthy();
  });

  it('renders pen color buttons in drawing view', () => {
    const tree = DrawingTestScreen({ view: 'drawing', config: SAMPLE_CONFIG, penColors: ['#000', '#f00', '#00f'] });
    const nodes = flatten(tree);
    const colorBtns = nodes.filter(n => n.props?.['data-color']);
    expect(colorBtns.length).toBe(3);
  });

  it('renders loading view with spinner', () => {
    const tree = DrawingTestScreen({ view: 'loading', config: SAMPLE_CONFIG, message: '<p>분석 중</p>' });
    const nodes = flatten(tree);
    const spinner = nodes.find(n => n.props?.className === 'dtest-spinner');
    expect(spinner).toBeTruthy();
  });

  it('renders questions view with askedQuestions', () => {
    const questions = [{ id: 'q1', text: '무엇을 그렸나요?' }, { id: 'q2', text: '기분은 어떤가요?' }];
    const tree = DrawingTestScreen({ view: 'questions', config: SAMPLE_CONFIG, askedQuestions: questions, drawingDataUrl: 'data:image/png;base64,test' });
    const nodes = flatten(tree);
    const textareas = nodes.filter(n => n.type === 'textarea');
    expect(textareas.length).toBe(2);
    expect(hasText(tree, '무엇을 그렸나요?')).toBe(true);
  });

  it('renders complete view', () => {
    const tree = DrawingTestScreen({ view: 'complete', config: SAMPLE_CONFIG });
    expect(hasText(tree, '잘했어요')).toBe(true);
    expect(hasText(tree, '대시보드로 돌아가기')).toBe(true);
  });
});
