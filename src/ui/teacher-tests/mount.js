import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { TeacherTestsView } from './TeacherTestsView.jsx';

const roots = new WeakMap();

export function mountTeacherTestsView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherTestsView: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(TeacherTestsView, opts));
  });
  return root;
}
