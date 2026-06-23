import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { TestHistorySectionView } from './TestHistorySectionView.jsx';

const roots = new WeakMap();

export function mountTestHistorySectionView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTestHistorySectionView: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(TestHistorySectionView, opts));
  });
  return root;
}

export function unmountTestHistorySectionView(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = roots.get(el);
  if (!root) return;
  root.unmount();
  roots.delete(el);
}

