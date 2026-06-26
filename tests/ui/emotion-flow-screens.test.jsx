import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { CounselingOptionsScreen } from '../../src/ui/emotion-flow/CounselingOptionsScreen.jsx';
import { EmotionRecommendationScreen } from '../../src/ui/emotion-flow/EmotionRecommendationScreen.jsx';
import { MealCheckScreen } from '../../src/ui/emotion-flow/MealCheckScreen.jsx';
import { AiChatModal } from '../../src/ui/emotion-flow/AiChatModal.jsx';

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

describe('CounselingOptionsScreen', () => {
  it('renders counseling-options container', () => {
    const tree = CounselingOptionsScreen({});
    expect(tree.props.id).toBe('counseling-options');
  });

  it('renders teacher-counseling button', () => {
    const tree = CounselingOptionsScreen({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'teacher-counseling')).toBe(true);
  });

  it('renders ai-counseling button', () => {
    const tree = CounselingOptionsScreen({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'ai-counseling')).toBe(true);
  });

  it('renders six counseling topic buttons', () => {
    const tree = CounselingOptionsScreen({});
    const nodes = flatten(tree);
    const topicBtns = nodes.filter(n => n.type === 'button' && n.props?.className === 'topic-btn');
    expect(topicBtns.length).toBe(6);
  });

  it('renders submit-counseling button', () => {
    const tree = CounselingOptionsScreen({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'submit-counseling')).toBe(true);
  });
});

describe('EmotionRecommendationScreen', () => {
  it('renders emotion-recommendation container', () => {
    const tree = EmotionRecommendationScreen({});
    expect(tree.props.id).toBe('emotion-recommendation');
  });

  it('renders 감정이 성공적으로 기록 heading', () => {
    const tree = EmotionRecommendationScreen({});
    expect(hasText(tree, '감정이 성공적으로 기록되었어요')).toBe(true);
  });

  it('renders try-recommendations and need-more-help buttons', () => {
    const tree = EmotionRecommendationScreen({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'try-recommendations')).toBe(true);
    expect(nodes.some(n => n.props?.id === 'need-more-help')).toBe(true);
  });
});

describe('MealCheckScreen', () => {
  it('renders meal-check-screen container', () => {
    const tree = MealCheckScreen({});
    expect(tree.props.id).toBe('meal-check-screen');
  });

  it('renders 오늘의 급식 heading', () => {
    const tree = MealCheckScreen({});
    expect(hasText(tree, '오늘의 급식')).toBe(true);
  });

  it('renders back button', () => {
    const tree = MealCheckScreen({});
    const nodes = flatten(tree);
    const backBtn = nodes.find(n => n.type === 'button' && n.props?.className === 'back-btn');
    expect(backBtn).toBeTruthy();
  });

  it('calls onBack when back button clicked', () => {
    const onBack = vi.fn();
    const tree = MealCheckScreen({ onBack });
    const nodes = flatten(tree);
    const backBtn = nodes.find(n => n.type === 'button' && n.props?.className === 'back-btn');
    backBtn.props.onClick();
    expect(onBack).toHaveBeenCalled();
  });

  it('renders prev and next date nav buttons', () => {
    const tree = MealCheckScreen({});
    const nodes = flatten(tree);
    const navBtns = nodes.filter(n => n.type === 'button' && n.props?.className === 'meal-date-btn');
    expect(navBtns.length).toBe(2);
  });

  it('calls onChangeMealDate with correct delta', () => {
    const onChangeMealDate = vi.fn();
    const tree = MealCheckScreen({ onChangeMealDate });
    const nodes = flatten(tree);
    const navBtns = nodes.filter(n => n.type === 'button' && n.props?.className === 'meal-date-btn');
    navBtns[0].props.onClick(); // prev = -1
    navBtns[1].props.onClick(); // next = +1
    expect(onChangeMealDate).toHaveBeenNthCalledWith(1, -1);
    expect(onChangeMealDate).toHaveBeenNthCalledWith(2, 1);
  });
});

describe('AiChatModal', () => {
  it('renders ai-chat-modal container', () => {
    const tree = AiChatModal({});
    expect(tree.props.id).toBe('ai-chat-modal');
  });

  it('renders chat-input textarea', () => {
    const tree = AiChatModal({});
    const nodes = flatten(tree);
    const textarea = nodes.find(n => n.type === 'textarea' && n.props?.id === 'chat-input');
    expect(textarea).toBeTruthy();
  });

  it('renders send-message button', () => {
    const tree = AiChatModal({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'send-message')).toBe(true);
  });

  it('renders AI 마음동송이 heading', () => {
    const tree = AiChatModal({});
    expect(hasText(tree, 'AI 마음동송이')).toBe(true);
  });
});
