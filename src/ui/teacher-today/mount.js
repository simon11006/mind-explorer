import React from 'react';
import { flushSync } from 'react-dom';
import { TeacherTodayView, TeacherTodayViewManaged } from './TeacherTodayView.jsx';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';

// #tab-content는 today/tests/students/counseling/resource-share 탭이 전부 공유하는 노드라
// createRoot를 노드당 한 번만 호출하는 공유 레지스트리를 쓴다(dom-root-registry.js 주석 참고).
export function mountTeacherTodayView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherTodayView: container not found:', container);
    return null;
  }
  const root = getOrCreateSharedRoot(el);
  const Component = opts.teacherInfo ? TeacherTodayViewManaged : TeacherTodayView;
  flushSync(() => {
    root.render(React.createElement(Component, opts));
  });
  return root;
}
