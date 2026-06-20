import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { LoginScreen } from './LoginScreen.jsx';

const roots = new WeakMap();

export function mountLoginScreen(container = 'login-screen') {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountLoginScreen: container not found:', container);
    return null;
  }

  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }

  flushSync(() => {
    root.render(React.createElement(LoginScreen));
  });
  return root;
}

if (typeof window !== 'undefined' && window.document) {
  mountLoginScreen();
}
