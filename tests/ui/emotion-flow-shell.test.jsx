import { describe, expect, it } from 'vitest';
import { EmotionFlowShell } from '../../src/ui/emotion-flow/EmotionFlowShell.jsx';

function flatten(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (typeof node.type === 'function') {
    return flatten(node.type(node.props || {}), out);
  }
  out.push(node);
  const children = node.props?.children;
  if (Array.isArray(children)) {
    children.forEach((child) => flatten(child, out));
  } else {
    flatten(children, out);
  }
  return out;
}

function nodesById(tree) {
  const map = new Map();
  for (const node of flatten(tree)) {
    if (node.props?.id) {
      map.set(node.props.id, node);
    }
  }
  return map;
}

describe('EmotionFlowShell', () => {
  it('preserves legacy screen containers used by emotion-module.js', () => {
    const ids = nodesById(EmotionFlowShell());
    expect([...ids.keys()]).toEqual(expect.arrayContaining([
      'emotion-selection',
      'emotion-buttons',
      'emotion-intensity',
      'selected-emotion-icon',
      'selected-emotion-text',
      'intensity-slider',
      'intensity-text',
      'intensity-next-btn',
      'emotion-reason',
      'reason-emotion-icon',
      'reason-emotion-text',
      'common-reasons',
      'emotion-reason-input',
      'submit-emotion',
      'emotion-recommendation',
      'recommendation-content',
      'try-recommendations',
      'need-more-help',
      'counseling-options',
      'teacher-counseling',
      'ai-counseling',
      'goto-board',
      'check-meal',
      'counseling-topics',
      'submit-counseling',
      'meal-check-screen',
      'meal-loading',
      'meal-date-nav',
      'meal-results',
      'meal-no-data',
      'ai-chat-modal',
      'close-ai-chat',
      'chat-messages',
      'chat-input',
      'send-message',
      'emotion-back-btn',
    ]));
  });

  it('keeps non-initial emotion screens hidden by default', () => {
    const ids = nodesById(EmotionFlowShell());
    for (const id of [
      'emotion-intensity',
      'emotion-reason',
      'emotion-recommendation',
      'counseling-options',
      'meal-check-screen',
      'ai-chat-modal',
    ]) {
      expect(ids.get(id).props.className).toContain('hidden');
    }
    expect(ids.get('emotion-selection').props.className).not.toContain('hidden');
  });
});
