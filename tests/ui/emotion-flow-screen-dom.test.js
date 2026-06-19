import { describe, expect, it } from 'vitest';
import { EMOTION_FLOW_SCREEN_IDS, showEmotionFlowScreen } from '../../src/ui/emotion-flow/screen-dom.js';

function screenNode() {
  const classes = new Set();
  return {
    classes,
    classList: {
      add(name) {
        classes.add(name);
      },
      remove(name) {
        classes.delete(name);
      },
      contains(name) {
        return classes.has(name);
      },
    },
    style: {},
  };
}

describe('showEmotionFlowScreen', () => {
  it('hides all emotion flow screens and shows the requested screen', () => {
    const nodes = Object.fromEntries(EMOTION_FLOW_SCREEN_IDS.map((id) => [id, screenNode()]));
    nodes['emotion-back-btn'] = screenNode();
    const doc = {
      getElementById(id) {
        return nodes[id] || null;
      },
    };

    expect(showEmotionFlowScreen({ documentRef: doc, contentId: 'meal-check-screen' })).toBe(true);
    expect(nodes['meal-check-screen'].classList.contains('hidden')).toBe(false);
    expect(nodes['ai-chat-modal'].classList.contains('hidden')).toBe(true);
    expect(nodes['emotion-back-btn'].style.display).toBe('');

    expect(showEmotionFlowScreen({ documentRef: doc, contentId: 'emotion-recommendation' })).toBe(true);
    expect(nodes['emotion-recommendation'].classList.contains('hidden')).toBe(false);
    expect(nodes['meal-check-screen'].classList.contains('hidden')).toBe(true);
    expect(nodes['emotion-back-btn'].style.display).toBe('none');
  });
});
