import React from 'react';
import { createRoot } from 'react-dom/client';
import { EmotionDiary } from './EmotionDiary.jsx';

const roots = new WeakMap();

export function mountEmotionDiary(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountEmotionDiary: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  root.render(React.createElement(EmotionDiary, opts));
  return root;
}
