import React from 'react';
import { createRoot } from 'react-dom/client';
import { StudentRecords } from './StudentRecords.jsx';

const roots = new WeakMap();

export function mountStudentRecords(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountStudentRecords: 컨테이너를 찾을 수 없습니다:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  root.render(React.createElement(StudentRecords, opts));
  return root;
}
