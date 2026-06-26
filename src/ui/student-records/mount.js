import React from 'react';
import { createRoot } from 'react-dom/client';
import { StudentRecords, StudentRecordsManaged } from './StudentRecords.jsx';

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
  const Component = opts.userInfo ? StudentRecordsManaged : StudentRecords;
  root.render(React.createElement(Component, opts));
  return root;
}
