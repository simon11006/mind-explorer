import { describe, expect, it } from 'vitest';
import { EmotionSelectionScreen } from '../../src/ui/emotion-flow/EmotionSelectionScreen.jsx';

function flatten(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  out.push(node);
  const children = node.props?.children;
  if (Array.isArray(children)) {
    children.forEach((child) => flatten(child, out));
  } else {
    flatten(children, out);
  }
  return out;
}

describe('EmotionSelectionScreen', () => {
  it('preserves the legacy emotion selection DOM contract', () => {
    const screen = EmotionSelectionScreen();
    expect(screen.props.id).toBe('emotion-selection');
    expect(screen.props.className).toBe('module-content');

    const nodes = flatten(screen);
    const title = nodes.find((node) => node.props?.['data-i18n'] === 'emotion.selectEmotion');
    const grid = nodes.find((node) => node.props?.id === 'emotion-buttons');
    expect(title.props['data-i18n']).toBe('emotion.selectEmotion');
    expect(grid.props.id).toBe('emotion-buttons');
    expect(grid.props.className).toBe('emotion-grid');
  });
});
