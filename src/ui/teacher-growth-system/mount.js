import React from 'react';
import { flushSync } from 'react-dom';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';
import { TeacherGrowthSystemView } from './TeacherGrowthSystemView.jsx';

// #tab-content는 여러 교사 탭이 공유하는 노드라 createRoot를 노드당 한 번만 호출하는
// 공유 레지스트리를 쓴다(dom-root-registry.js 주석 참고).
export function mountTeacherGrowthSystemView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return null;
  const root = getOrCreateSharedRoot(el);
  flushSync(() => root.render(React.createElement(TeacherGrowthSystemView, opts)));
  return root;
}
