import React from 'react';
import { flushSync } from 'react-dom';
import { getOrCreateSharedRoot } from './dom-root-registry.js';
import { TeacherLoadingSpinner } from './TeacherLoadingSpinner.jsx';

/*
 * #tab-content는 today/students/tests/counseling/resource-share/analysis/
 * teacher-management/relationships/school-mgmt/settings/worry-board가 전부
 * 공유하는 React 루트(getOrCreateSharedRoot)다. teacher/t-main.js의 loadTab()이
 * 탭 전환마다 이 노드에 직접 innerHTML로 로딩 스피너를 그리면, React가 모르는
 * 사이 DOM이 사라져 그 다음 탭의 mountTeacherXxxView() 재조정이 화면에 반영되지
 * 않고 로딩 스피너에 멈추는 버그가 있었음(라이브 테스트로 발견 — analysis 탭
 * 진입 시 재현). 로딩 스피너도 같은 공유 루트를 통해 React로 그려 항상 React가
 * 이 노드를 소유하게 한다.
 */
export function mountTeacherLoadingSpinner(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherLoadingSpinner: container not found:', container);
    return null;
  }
  const root = getOrCreateSharedRoot(el);
  flushSync(() => {
    root.render(React.createElement(TeacherLoadingSpinner, opts));
  });
  return root;
}
