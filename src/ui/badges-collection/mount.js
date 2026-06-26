import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { BadgesCollection, BadgesCollectionManaged } from './BadgesCollection.jsx';

const roots = new WeakMap();

export function mountBadgesCollection(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountBadgesCollection: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  const Component = opts.userInfo ? BadgesCollectionManaged : BadgesCollection;
  flushSync(() => {
    root.render(React.createElement(Component, opts));
  });
  return root;
}
