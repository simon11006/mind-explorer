import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { PersonalityModuleShell } from './PersonalityModuleShell.jsx';

const roots = new WeakMap();

export function mountPersonalityModuleShell(container = 'personality-module') {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountPersonalityModuleShell: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(PersonalityModuleShell));
  });
  return root;
}

if (typeof window !== 'undefined' && window.document) {
  mountPersonalityModuleShell();
}
