// 체험 모드일 때만 화면 아래 표시줄·안내·자동 로그인(DemoRoot)을 붙인다.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { isDemoMode, getDemoRole } from '../../app/demo/demo-mode.js';
import { DemoRoot } from './DemoRoot.jsx';

export function mountDemoUi() {
  if (!isDemoMode() || typeof document === 'undefined') return null;
  let host = document.getElementById('mte-demo-root');
  if (!host) {
    host = document.createElement('div');
    host.id = 'mte-demo-root';
    document.body.appendChild(host);
  }
  const root = createRoot(host);
  root.render(React.createElement(DemoRoot, { role: getDemoRole() }));
  return root;
}

if (typeof window !== 'undefined' && window.document && isDemoMode()) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mountDemoUi(), { once: true });
  } else {
    mountDemoUi();
  }
}
