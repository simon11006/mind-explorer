import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { RelationshipModuleShell } from './RelationshipModuleShell.jsx';

const roots = new WeakMap();

export function mountRelationshipModuleShell(container = 'relationship-module') {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountRelationshipModuleShell: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(RelationshipModuleShell));
  });
  return root;
}

if (typeof window !== 'undefined' && window.document) {
  mountRelationshipModuleShell();
}
