import React from 'react';
import { flushSync } from 'react-dom';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';
import { TeacherManagementView } from './TeacherManagementView.jsx';

export function mountTeacherManagementView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return null;
  const root = getOrCreateSharedRoot(el);
  flushSync(() => root.render(React.createElement(TeacherManagementView, opts)));
  return root;
}

export function unmountTeacherManagementView(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = getOrCreateSharedRoot(el);
  flushSync(() => root.render(null));
}
