import React from 'react';
import { createRoot } from 'react-dom/client';
import { MeasurementView } from './MeasurementView.jsx';

const roots = new WeakMap();

export function mountMeasurementView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountMeasurementView: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  root.render(React.createElement(MeasurementView, opts));
  return root;
}
