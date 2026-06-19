import { describe, expect, it } from 'vitest';
import { renderSelectedEmotion } from '../../src/ui/emotion-flow/selected-dom.js';

function fakeDocument() {
  const elements = new Map();
  return {
    create(id) {
      const element = { textContent: '', style: {} };
      elements.set(id, element);
      return element;
    },
    getElementById(id) {
      return elements.get(id) || null;
    },
  };
}

describe('renderSelectedEmotion', () => {
  it('renders translated selected emotion text and icon', () => {
    const documentRef = fakeDocument();
    const icon = documentRef.create('selected-emotion-icon');
    const text = documentRef.create('selected-emotion-text');

    const rendered = renderSelectedEmotion({
      documentRef,
      emotion: { name: '행복', icon: '😊' },
      iconId: 'selected-emotion-icon',
      textId: 'selected-emotion-text',
      translateEmotion: (name) => `${name}!`,
    });

    expect(rendered).toBe(true);
    expect(icon.textContent).toBe('😊');
    expect(icon.style.fontSize).toBe('3em');
    expect(text.textContent).toBe('행복!');
  });

  it('can include intensity in reason text', () => {
    const documentRef = fakeDocument();
    documentRef.create('reason-emotion-text');

    renderSelectedEmotion({
      documentRef,
      emotion: { name: '슬픔', icon: '😢' },
      textId: 'reason-emotion-text',
      includeIntensity: true,
      intensity: 4,
    });

    expect(documentRef.getElementById('reason-emotion-text').textContent).toBe('슬픔 (강도: 4)');
  });
});
