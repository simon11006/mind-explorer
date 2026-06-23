import React from 'react';
import { flushSync } from 'react-dom';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';
import { TeacherWorryBoardView } from './TeacherWorryBoardView.jsx';

export function mountTeacherWorryBoardView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return null;
  const root = getOrCreateSharedRoot(el);
  flushSync(() => root.render(React.createElement(TeacherWorryBoardView, opts)));
  return root;
}

export function unmountTeacherWorryBoardView(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = getOrCreateSharedRoot(el);
  flushSync(() => root.render(null));
}
