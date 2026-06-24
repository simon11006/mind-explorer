import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { AppStateProvider } from '../../app/AppStateContext.jsx';
import { TeacherShell } from './TeacherShell.jsx';

const roots = new WeakMap();

export function mountTeacherShell(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherShell: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  // flushSync forces synchronous render so #tab-content exists
  // before the caller's loadTab() runs immediately after mount.
  flushSync(() => {
    root.render(
      React.createElement(AppStateProvider, null,
        React.createElement(TeacherShell, opts)
      )
    );
  });
  return root;
}
