import React from 'react';
import { flushSync } from 'react-dom';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';
import { TeacherSettingsView, TeacherSettingsViewManaged } from './TeacherSettingsView.jsx';

export function mountTeacherSettingsView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return null;
  const root = getOrCreateSharedRoot(el);
  const Component = (opts.isAdminMode && opts.teacherInfo) ? TeacherSettingsViewManaged : TeacherSettingsView;
  flushSync(() => root.render(React.createElement(Component, opts)));
  return root;
}

export function unmountTeacherSettingsView(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = getOrCreateSharedRoot(el);
  flushSync(() => root.render(null));
}
