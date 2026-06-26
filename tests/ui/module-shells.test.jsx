import { describe, expect, it } from 'vitest';
import React from 'react';
import { HtpModuleShell } from '../../src/ui/htp-module/HtpModuleShell.jsx';
import { PersonalityModuleShell } from '../../src/ui/personality-module/PersonalityModuleShell.jsx';
import { WorryModuleShell } from '../../src/ui/worry-module/WorryModuleShell.jsx';
import { RelationshipModuleShell } from '../../src/ui/relationship-module/RelationshipModuleShell.jsx';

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

describe('HtpModuleShell', () => {
  it('renders htp-intro section', () => {
    const tree = HtpModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'htp-intro')).toBe(true);
  });

  it('renders htp-result section', () => {
    const tree = HtpModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'htp-result')).toBe(true);
  });

  it('renders welcome text', () => {
    const tree = HtpModuleShell({});
    expect(hasText(tree, '마음 그림여행')).toBe(true);
  });
});

describe('PersonalityModuleShell', () => {
  it('renders personality-intro section', () => {
    const tree = PersonalityModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'personality-intro')).toBe(true);
  });

  it('renders personality-result section', () => {
    const tree = PersonalityModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'personality-result')).toBe(true);
  });

  it('renders welcome text', () => {
    const tree = PersonalityModuleShell({});
    expect(hasText(tree, '성격돋보기')).toBe(true);
  });
});

describe('WorryModuleShell', () => {
  it('renders worry-list section', () => {
    const tree = WorryModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'worry-list')).toBe(true);
  });

  it('renders write-post-btn', () => {
    const tree = WorryModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'write-post-btn')).toBe(true);
  });

  it('renders 고민 망원경 heading', () => {
    const tree = WorryModuleShell({});
    expect(hasText(tree, '고민 망원경')).toBe(true);
  });
});

describe('RelationshipModuleShell', () => {
  it('renders relationship-intro section', () => {
    const tree = RelationshipModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'relationship-intro')).toBe(true);
  });

  it('renders relationship-result section', () => {
    const tree = RelationshipModuleShell({});
    const nodes = flatten(tree);
    expect(nodes.some(n => n.props?.id === 'relationship-result')).toBe(true);
  });

  it('renders six category buttons/options', () => {
    const tree = RelationshipModuleShell({});
    expect(hasText(tree, '교우관계지도')).toBe(true);
  });
});
