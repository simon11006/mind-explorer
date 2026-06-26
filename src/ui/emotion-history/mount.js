import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { EmotionHistoryView, EmotionHistoryViewManaged } from './EmotionHistoryView.jsx';

const roots = new WeakMap();

export function mountEmotionHistoryView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountEmotionHistoryView: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  const Component = opts.userInfo ? EmotionHistoryViewManaged : EmotionHistoryView;
  flushSync(() => {
    root.render(React.createElement(Component, opts));
  });
  return root;
}

export function unmountEmotionHistoryView(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = roots.get(el);
  if (!root) return;
  root.unmount();
  roots.delete(el);
}

