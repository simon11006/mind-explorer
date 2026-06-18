import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { TeacherStudentsView } from './TeacherStudentsView.jsx';

const roots = new WeakMap();

export function mountTeacherStudentsView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherStudentsView: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(TeacherStudentsView, opts));
  });
  return root;
}
