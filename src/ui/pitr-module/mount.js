import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { PitrModuleShell } from './PitrModuleShell.jsx';

const roots = new WeakMap();

export function mountPitrModuleShell(container = 'pitr-module') {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountPitrModuleShell: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(PitrModuleShell));
  });
  return root;
}

if (typeof window !== 'undefined' && window.document) {
  mountPitrModuleShell();
}
