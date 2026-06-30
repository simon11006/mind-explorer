import React from 'react';
import { flushSync } from 'react-dom';
import { SctTeacherReportView } from './SctTeacherReportView.jsx';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';

// #tab-content는 today/tests/students/counseling/resource-share 탭이 전부 공유하는 노드라
// createRoot를 노드당 한 번만 호출하는 공유 레지스트리를 쓴다(dom-root-registry.js 주석 참고).
// teacher/t-sct.js의 showSCTDetail()이 검사현황 탭(TeacherTestsView, 같은 #tab-content)에서
// 드릴다운으로 들어오는 화면이라 같은 레지스트리를 재사용해야 탭 복귀 시 정상 동작한다.
export function mountSctTeacherReportView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountSctTeacherReportView: container not found:', container);
    return null;
  }
  const root = getOrCreateSharedRoot(el);
  flushSync(() => {
    root.render(React.createElement(SctTeacherReportView, opts));
  });
  return root;
}
