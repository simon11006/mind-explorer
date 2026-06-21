import React from 'react';
import { flushSync } from 'react-dom';
import { getOrCreateRoot } from '../shared/dom-root-registry.js';
import { TeacherSettingsView } from './TeacherSettingsView.jsx';

export function mountTeacherSettingsView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return null;
  const root = getOrCreateRoot(el);
  flushSync(() => root.render(React.createElement(TeacherSettingsView, opts)));
  return root;
}

export function unmountTeacherSettingsView(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = getOrCreateRoot(el);
  flushSync(() => root.render(null));
}
