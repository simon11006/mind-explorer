import React from 'react';
import { flushSync } from 'react-dom';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';
import { TeacherStudentHomeView } from './TeacherStudentHomeView.jsx';

export function mountTeacherStudentHomeView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return null;
  const root = getOrCreateSharedRoot(el);
  flushSync(() => root.render(React.createElement(TeacherStudentHomeView, opts)));
  return root;
}
