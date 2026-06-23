import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { RelationshipResultView } from './RelationshipResultView.jsx';

const roots = new WeakMap();

export function mountRelationshipResultView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountRelationshipResultView: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(RelationshipResultView, opts));
  });
  return root;
}

export function unmountRelationshipResultView(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = roots.get(el);
  if (!root) return;
  root.unmount();
  roots.delete(el);
}

