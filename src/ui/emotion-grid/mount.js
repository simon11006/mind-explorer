import React from 'react';
import { createRoot } from 'react-dom/client';
import { EmotionGrid } from './EmotionGrid.jsx';

const roots = new WeakMap();

export function mountEmotionGrid(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountEmotionGrid: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  root.render(React.createElement(EmotionGrid, opts));
  return root;
}
