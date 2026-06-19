import { describe, expect, it } from 'vitest';
import { EmotionSelectionScreen } from '../../src/ui/emotion-flow/EmotionSelectionScreen.jsx';

describe('EmotionSelectionScreen', () => {
  it('preserves the legacy emotion selection DOM contract', () => {
    const screen = EmotionSelectionScreen();
    expect(screen.props.id).toBe('emotion-selection');
    expect(screen.props.className).toBe('module-content');

    const [title, grid] = screen.props.children;
    expect(title.props['data-i18n']).toBe('emotion.selectEmotion');
    expect(grid.props.id).toBe('emotion-buttons');
    expect(grid.props.className).toBe('emotion-grid');
  });
});
