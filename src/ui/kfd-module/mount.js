import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { KfdModuleShell } from './KfdModuleShell.jsx';

const roots = new WeakMap();

export function mountKfdModuleShell(container = 'kfd-module') {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountKfdModuleShell: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(KfdModuleShell));
  });
  return root;
}

if (typeof window !== 'undefined' && window.document) {
  mountKfdModuleShell();
}
