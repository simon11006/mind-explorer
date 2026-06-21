import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { HtpModuleShell } from './HtpModuleShell.jsx';

const roots = new WeakMap();

export function mountHtpModuleShell(container = 'htp-module') {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountHtpModuleShell: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(HtpModuleShell));
  });
  return root;
}

if (typeof window !== 'undefined' && window.document) {
  mountHtpModuleShell();
}
