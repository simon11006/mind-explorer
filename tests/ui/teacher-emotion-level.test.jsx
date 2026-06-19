import { describe, expect, it, vi } from 'vitest';
import { TeacherEmotionLevelControl } from '../../src/ui/teacher-emotion-level/TeacherEmotionLevelControl.jsx';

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

describe('TeacherEmotionLevelControl', () => {
  it('renders level controls, current emotions, next emotions, and progress summary', () => {
    const tree = TeacherEmotionLevelControl({
      level: 3,
      max: 8,
      emotions: [{ icon: '🙂', name: '기뻐' }],
      next: [{ icon: '😌', name: '평온해' }],
      progressSummary: { completed: 2, names: ['가', '나'] },
    });

    const text = flatten(tree)
      .flatMap((node) => node.props?.children || [])
      .join(' ');

    expect(text).toContain('현재 ');
    expect(text).toContain('기뻐');
    expect(text).toContain('평온해');
    expect(text).toContain('이번 단계 학습 완료: ');
  });

  it('wires adjustment callbacks through buttons', () => {
    const onAdjust = vi.fn();
    const tree = TeacherEmotionLevelControl({
      level: 2,
      emotions: [],
      next: [],
      onAdjust,
    });
    const buttons = flatten(tree).filter((node) => node.type === 'button');

    buttons[0].props.onClick();
    buttons[1].props.onClick();

    expect(onAdjust.mock.calls).toEqual([[-1], [1]]);
  });
});
