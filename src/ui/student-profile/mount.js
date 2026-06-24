import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { AppStateProvider } from '../../app/AppStateContext.jsx';
import { StudentProfileShell } from './StudentProfileShell.jsx';

const roots = new WeakMap();

export function mountStudentProfileShell(container = 'student-profile') {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountStudentProfileShell: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(
      React.createElement(AppStateProvider, null,
        React.createElement(StudentProfileShell)
      )
    );
  });
  return root;
}

if (typeof window !== 'undefined' && window.document) {
  mountStudentProfileShell();
}
