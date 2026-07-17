import React from 'react';
import { flushSync } from 'react-dom';
import { PersonalityTeacherReportView } from './PersonalityTeacherReportView.jsx';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';

// #tab-content는 today/tests/students/counseling/resource-share 탭이 공유하는 노드라
// (teacher-report-html/mount.js와 동일한 이유로) 공유 루트 레지스트리를 쓴다.
export function mountPersonalityTeacherReportView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountPersonalityTeacherReportView: container not found:', container);
    return null;
  }
  const root = getOrCreateSharedRoot(el);
  flushSync(() => {
    root.render(React.createElement(PersonalityTeacherReportView, opts));
  });
  return root;
}
