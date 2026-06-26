import React from 'react';
import { flushSync } from 'react-dom';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';
import { TeacherWorryBoardView, TeacherWorryBoardViewManaged } from './TeacherWorryBoardView.jsx';

export function mountTeacherWorryBoardView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return null;
  const root = getOrCreateSharedRoot(el);
  const Component = opts.teacherInfo ? TeacherWorryBoardViewManaged : TeacherWorryBoardView;
  flushSync(() => root.render(React.createElement(Component, opts)));
  return root;
}

export function unmountTeacherWorryBoardView(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = getOrCreateSharedRoot(el);
  flushSync(() => root.render(null));
}
