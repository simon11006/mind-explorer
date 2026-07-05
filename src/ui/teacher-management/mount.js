import React from 'react';
import { flushSync } from 'react-dom';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';
import { TeacherManagementView, TeacherManagementViewManaged } from './TeacherManagementView.jsx';

export function mountTeacherManagementView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return null;
  const root = getOrCreateSharedRoot(el);
  const Component = opts.accessDenied ? TeacherManagementView : TeacherManagementViewManaged;
  flushSync(() => root.render(React.createElement(Component, opts)));
  return root;
}

export function unmountTeacherManagementView(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = getOrCreateSharedRoot(el);
  flushSync(() => root.render(null));
}
