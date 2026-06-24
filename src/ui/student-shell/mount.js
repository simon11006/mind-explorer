import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { AppStateProvider } from '../../app/AppStateContext.jsx';
import { StudentDashboardShell } from './StudentDashboardShell.jsx';

const roots = new WeakMap();

export function mountStudentDashboardShell(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountStudentDashboardShell: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(
      React.createElement(AppStateProvider, null,
        React.createElement(StudentDashboardShell)
      )
    );
  });
  return root;
}
