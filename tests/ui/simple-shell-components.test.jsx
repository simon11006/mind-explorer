import { describe, expect, it } from 'vitest';
import React from 'react';
import { TeacherLoadingSpinner } from '../../src/ui/shared/TeacherLoadingSpinner.jsx';
import { LegacyTestModuleShell } from '../../src/ui/legacy-test-modules/LegacyTestModules.jsx';
import { EmotionModuleFooter } from '../../src/ui/emotion-flow/EmotionModuleFooter.jsx';
import { SctModuleShell } from '../../src/ui/sct-module/SctModuleShell.jsx';
import { EmotionLearningShell } from '../../src/ui/emotion-learning/EmotionLearningShell.jsx';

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

describe('TeacherLoadingSpinner', () => {
  it('renders with default text', () => {
    const tree = TeacherLoadingSpinner({});
    expect(hasText(tree, '데이터를 불러오는 중')).toBe(true);
    expect(hasText(tree, '잠시만 기다려주세요')).toBe(true);
  });

  it('renders custom text and subtext', () => {
    const tree = TeacherLoadingSpinner({ text: '로딩 중', subtext: '잠깐만요' });
    expect(hasText(tree, '로딩 중')).toBe(true);
    expect(hasText(tree, '잠깐만요')).toBe(true);
  });

  it('renders three dot elements', () => {
    const tree = TeacherLoadingSpinner({});
    const nodes = flatten(tree);
    const dots = nodes.filter(n => n.props?.className === 'dot');
    expect(dots.length).toBe(3);
  });
});

describe('LegacyTestModuleShell', () => {
  it('renders with legacy-test-module-shell class', () => {
    const tree = LegacyTestModuleShell({ html: '<p>레거시</p>', moduleId: 'sct' });
    expect(tree.props.className).toBe('legacy-test-module-shell');
  });

  it('passes moduleId to data-legacy-module-id', () => {
    const tree = LegacyTestModuleShell({ html: '', moduleId: 'htp' });
    expect(tree.props['data-legacy-module-id']).toBe('htp');
  });

  it('passes html to dangerouslySetInnerHTML', () => {
    const tree = LegacyTestModuleShell({ html: '<div>모듈</div>', moduleId: 'sct' });
    expect(tree.props.dangerouslySetInnerHTML.__html).toBe('<div>모듈</div>');
  });
});

describe('EmotionModuleFooter', () => {
  it('renders module-footer div', () => {
    const tree = EmotionModuleFooter({});
    expect(tree.props.className).toBe('module-footer');
  });

  it('renders emotion-back-btn button', () => {
    const tree = EmotionModuleFooter({});
    const nodes = flatten(tree);
    const btn = nodes.find(n => n.props?.id === 'emotion-back-btn');
    expect(btn).toBeTruthy();
  });

  it('renders 돌아가기 text', () => {
    const tree = EmotionModuleFooter({});
    expect(hasText(tree, '돌아가기')).toBe(true);
  });
});

describe('SctModuleShell', () => {
  it('renders sct-intro section', () => {
    const tree = SctModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'sct-intro')).toBe(true);
  });

  it('renders sct-question section', () => {
    const tree = SctModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'sct-question')).toBe(true);
  });

  it('renders sct-result section', () => {
    const tree = SctModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'sct-result')).toBe(true);
  });

  it('renders start-sct button', () => {
    const tree = SctModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'start-sct')).toBe(true);
  });

  it('renders sct-answer textarea', () => {
    const tree = SctModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.type === 'textarea' && n.props?.id === 'sct-answer')).toBe(true);
  });
});

describe('EmotionLearningShell', () => {
  it('renders emotion-learning-mount container', () => {
    const tree = EmotionLearningShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'emotion-learning-mount')).toBe(true);
  });

  it('renders 돌아가기 button with data-action', () => {
    const tree = EmotionLearningShell({});
    const nodes = flatten(tree);
    const btn = nodes.find(n => n.type === 'button' && n.props?.['data-action'] === 'go-student-dashboard');
    expect(btn).toBeTruthy();
  });
});
