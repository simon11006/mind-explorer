import React from 'react';
import { flushSync } from 'react-dom';
import { TeacherTestsView } from './TeacherTestsView.jsx';
import { usePitrStatuses } from './usePitrStatuses.js';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';

function TeacherTestsViewWithPitr(opts) {
  const { statuses: pitrStatuses } = usePitrStatuses(opts.sortedStudents);
  return React.createElement(TeacherTestsView, { ...opts, pitrStatuses });
}

// #tab-content는 today/tests/students/counseling/resource-share 탭이 전부 공유하는 노드라
// createRoot를 노드당 한 번만 호출하는 공유 레지스트리를 쓴다(dom-root-registry.js 주석 참고).
export function mountTeacherTestsView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherTestsView: container not found:', container);
    return null;
  }
  const root = getOrCreateSharedRoot(el);
  flushSync(() => {
    root.render(React.createElement(TeacherTestsViewWithPitr, opts));
  });
  return root;
}
