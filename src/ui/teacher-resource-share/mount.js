import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { TeacherResourceShareView } from './TeacherResourceShareView.jsx';
import { ResourcePostListView } from './ResourcePostListView.jsx';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';

// #tab-content는 today/tests/students/counseling/resource-share 탭이 전부 공유하는 노드라
// createRoot를 노드당 한 번만 호출하는 공유 레지스트리를 쓴다(dom-root-registry.js 주석 참고).
export function mountTeacherResourceShareView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherResourceShareView: container not found:', container);
    return null;
  }
  const root = getOrCreateSharedRoot(el);
  flushSync(() => {
    root.render(React.createElement(TeacherResourceShareView, opts));
  });
  return root;
}

// #resource-content는 'list' 화면일 때만 이 루트가 소유한다. write/view/edit로 전환할 때는
// unmountTeacherResourcePostList로 반드시 정리한 뒤 기존 문자열 렌더로 넘겨야 한다(같은 DOM
// 노드를 React 루트와 raw innerHTML이 번갈아 가지면 다음 렌더가 깨질 수 있음).
const listRoots = new WeakMap();

export function mountTeacherResourcePostList(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherResourcePostList: container not found:', container);
    return null;
  }
  let root = listRoots.get(el);
  if (!root) {
    root = createRoot(el);
    listRoots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(ResourcePostListView, opts));
  });
  return root;
}

export function unmountTeacherResourcePostList(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = listRoots.get(el);
  if (root) {
    root.unmount();
    listRoots.delete(el);
  }
}
