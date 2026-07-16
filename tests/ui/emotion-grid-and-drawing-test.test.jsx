/* @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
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
  afterEach(() => cleanup());

  it('guides students to level-one learning when the compass is locked', () => {
    const { container } = render(<EmotionGrid emotions={[]} />);
    expect(container.textContent).toContain('기본 감정을 먼저 배우고 있어요');
    expect(container.querySelector('.emotion-learning-lock')).toBeTruthy();
  });

  it('renders flat buttons when useFamilies=false', () => {
    const { container } = render(<EmotionGrid emotions={SAMPLE_EMOTIONS} useFamilies={false} />);
    expect(container.querySelectorAll('button[data-emotion]').length).toBe(2);
  });

  it('renders emotion names', () => {
    const { getByText } = render(<EmotionGrid emotions={SAMPLE_EMOTIONS} useFamilies={false} />);
    expect(getByText('행복')).toBeTruthy();
    expect(getByText('슬픔')).toBeTruthy();
  });

  it('calls onSelect when emotion button clicked', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <EmotionGrid emotions={SAMPLE_EMOTIONS} useFamilies={false} onSelect={onSelect} />
    );
    fireEvent.click(container.querySelector('button[data-emotion="행복"]'));
    expect(onSelect).toHaveBeenCalledWith('행복');
  });

  it('uses getName to render translated names', () => {
    const getName = (name) => name === '행복' ? 'Happy' : name;
    const { getByText } = render(
      <EmotionGrid emotions={SAMPLE_EMOTIONS} useFamilies={false} getName={getName} />
    );
    expect(getByText('Happy')).toBeTruthy();
  });

  it('renders family choices first when useFamilies=true and emotions have family', () => {
    const familyEmotions = [
      { name: '기쁨', icon: '😊', color: '#FFD700', category: 'positive', family: 'joy', energy: 2, valence: 2 },
      { name: '설렘', icon: '🥰', color: '#FF69B4', category: 'positive', family: 'joy', energy: 1, valence: 2 },
    ];
    const { container, getByText } = render(<EmotionGrid emotions={familyEmotions} useFamilies={true} />);
    expect(container.querySelectorAll('button[data-family]').length).toBe(1);
    expect(getByText('기쁘고 신나는 마음')).toBeTruthy();
    expect(getByText('2개 감정')).toBeTruthy();
  });

  it('opens a family detail and returns to family choices', () => {
    const familyEmotions = [
      { name: '기쁨', icon: '😊', color: '#FFD700', category: 'positive', family: 'joy', energy: 2, valence: 2 },
      { name: '설렘', icon: '🥰', color: '#FF69B4', category: 'positive', family: 'joy', energy: 1, valence: 2 },
      { name: '편안', icon: '😌', color: '#98FB98', category: 'positive', family: 'calm', energy: 0, valence: 2 },
    ];
    const { container, getByText } = render(<EmotionGrid emotions={familyEmotions} useFamilies={true} />);

    fireEvent.click(container.querySelector('button[data-family="joy"]'));
    expect(container.querySelector('.emotion-family-detail')).toBeTruthy();
    expect(container.querySelectorAll('button[data-emotion]').length).toBe(2);
    expect(getByText('기쁨')).toBeTruthy();

    fireEvent.click(getByText('다른 마음'));
    expect(container.querySelectorAll('button[data-family]').length).toBe(2);
  });

  it('recommends an emotion from a written situation and selects it', () => {
    const onSelect = vi.fn();
    const familyEmotions = [
      { name: '행복해', icon: '😊', color: '#FFD700', category: 'positive', family: 'joy', energy: 1, valence: 2, unlockLevel: 1 },
      { name: '걱정돼', icon: '😰', color: '#708090', category: 'negative', family: 'worry', energy: 1, valence: -2, unlockLevel: 1 },
      { name: '떨려', icon: '🫨', color: '#9575CD', category: 'negative', family: 'worry', energy: 2, valence: -1, unlockLevel: 7 },
    ];
    const { container, getByText } = render(
      <EmotionGrid emotions={familyEmotions} useFamilies={true} onSelect={onSelect} />
    );

    fireEvent.click(getByText('내 감정을 잘 모르겠어요'));
    fireEvent.change(container.querySelector('.emotion-assist-textarea'), {
      target: { value: '발표를 해야 해서 손이 떨리고 걱정됐어요.' },
    });
    fireEvent.click(getByText('가까운 감정 찾기'));

    expect(getByText('추천 감정')).toBeTruthy();
    expect(getByText('떨려')).toBeTruthy();

    fireEvent.click(getByText('이 감정으로 강도 체크하기'));
    expect(onSelect).toHaveBeenCalledWith('떨려');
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
