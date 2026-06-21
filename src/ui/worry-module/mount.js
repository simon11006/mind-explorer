import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { WorryModuleShell } from './WorryModuleShell.jsx';

const roots = new WeakMap();

export function mountWorryModuleShell(container = 'worry-module') {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountWorryModuleShell: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(WorryModuleShell));
  });
  return root;
}

if (typeof window !== 'undefined' && window.document) {
  mountWorryModuleShell();
}
