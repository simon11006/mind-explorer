import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { LegacyTestModuleShell } from './LegacyTestModules.jsx';

const roots = new Map();

export const LEGACY_TEST_MODULE_IDS = [
  'sct-module',
  'htp-module',
  'worry-module',
  'personality-module',
  'relationship-module',
];

export function mountLegacyTestModuleShell(moduleId) {
  const element = document.getElementById(moduleId);
  if (!element || element.dataset.reactMigrated === 'legacy-test-module-shell') {
    return false;
  }

  const html = element.innerHTML;
  if (!html.trim()) {
    return false;
  }

  let root = roots.get(moduleId);
  if (!root) {
    root = createRoot(element);
    roots.set(moduleId, root);
  }

  flushSync(() => {
    root.render(React.createElement(LegacyTestModuleShell, { html, moduleId }));
  });
  element.dataset.reactMigrated = 'legacy-test-module-shell';
  return true;
}

export function mountLegacyTestModuleShells(moduleIds = LEGACY_TEST_MODULE_IDS) {
  return moduleIds.filter((moduleId) => mountLegacyTestModuleShell(moduleId));
}
