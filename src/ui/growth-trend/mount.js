import React from 'react';
import { createRoot } from 'react-dom/client';
import { GrowthTrend } from './GrowthTrend.jsx';

const roots = new WeakMap();

export function mountGrowthTrend(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountGrowthTrend: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  root.render(React.createElement(GrowthTrend, opts));
  return root;
}
