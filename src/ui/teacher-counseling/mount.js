import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { TeacherCounselingView, TeacherCounselingViewManaged } from './TeacherCounselingView.jsx';
import { RequestsView } from './RequestsView.jsx';
import { RecordsViewManaged } from './RecordsViewManaged.jsx';
import { ScheduleView } from './ScheduleView.jsx';
import { CounselingConductForm, CounselingEditForm, CounselingRecordExtras } from './CounselingConductForm.jsx';
import { getCounselingClassContext } from './past-record.js';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';

// #tab-content는 today/tests/students/counseling/resource-share 탭이 전부 공유하는 노드라
// createRoot를 노드당 한 번만 호출하는 공유 레지스트리를 쓴다(dom-root-registry.js 주석 참고).
export function mountTeacherCounselingView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherCounselingView: container not found:', container);
    return null;
  }
  const root = getOrCreateSharedRoot(el);
  const Component = opts.teacherInfo ? TeacherCounselingViewManaged : TeacherCounselingView;
  flushSync(() => {
    root.render(React.createElement(Component, opts));
  });
  return root;
}

// #counseling-content는 'requests' 탭일 때만 이 루트가 소유한다. 'schedule'/'records'로
// 전환할 때는 unmountTeacherCounselingRequests로 반드시 정리한 뒤 기존 문자열 렌더로 넘겨야
// 한다(같은 DOM 노드를 React 루트와 raw innerHTML이 번갈아 가지면 다음 렌더가 깨질 수 있음).
const requestsRoots = new WeakMap();

export function mountTeacherCounselingRequests(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherCounselingRequests: container not found:', container);
    return null;
  }
  let root = requestsRoots.get(el);
  if (!root) {
    root = createRoot(el);
    requestsRoots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(RequestsView, opts));
  });
  return root;
}

export function unmountTeacherCounselingRequests(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = requestsRoots.get(el);
  if (root) {
    root.unmount();
    requestsRoots.delete(el);
  }
}

// 'records' 탭도 같은 이유로 독립 루트를 쓴다 — 'requests'/'schedule'로 나갈 때 반드시 unmount.
const recordsRoots = new WeakMap();

// 학생별 보기의 명단. 참조가 바뀌면 다시 조회하므로 모듈에 하나만 둔다.
function loadRecordsClassStudents() {
  const { school, grade, classNum } = getCounselingClassContext();
  return window.getStudentsByClass(school, grade, classNum);
}

export function mountTeacherCounselingRecords(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherCounselingRecords: container not found:', container);
    return null;
  }
  let root = recordsRoots.get(el);
  if (!root) {
    root = createRoot(el);
    recordsRoots.set(el, root);
  }
  flushSync(() => {
    // 학급이 바뀌면(관리자 필터) 이전 학급 명단이 남지 않도록 key로 새로 그린다.
    const { school, grade, classNum } = getCounselingClassContext();
    root.render(React.createElement(RecordsViewManaged, {
      key: `${school}|${grade}|${classNum}`,
      loadStudents: loadRecordsClassStudents,
      ...opts,
    }));
  });
  return root;
}

export function unmountTeacherCounselingRecords(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = recordsRoots.get(el);
  if (root) {
    root.unmount();
    recordsRoots.delete(el);
  }
}

// 'schedule' 탭도 같은 이유로 독립 루트를 쓴다 — 'requests'/'records'로 나갈 때 반드시 unmount.
const scheduleRoots = new WeakMap();

export function mountTeacherCounselingSchedule(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherCounselingSchedule: container not found:', container);
    return null;
  }
  let root = scheduleRoots.get(el);
  if (!root) {
    root = createRoot(el);
    scheduleRoots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(ScheduleView, opts));
  });
  return root;
}

export function unmountTeacherCounselingSchedule(container) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return;
  const root = scheduleRoots.get(el);
  if (root) {
    root.unmount();
    scheduleRoots.delete(el);
  }
}

// 모달(.modal-body) 안의 자리표시 div에 그리는 루트들. hideModal()이 innerHTML을 비우면
// 노드째 사라지므로, 같은 노드에 다시 그릴 때만 기존 루트를 재사용한다.
const modalRoots = new WeakMap();

function renderIntoModalNode(container, element) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('counseling modal mount: container not found:', container);
    return null;
  }
  let root = modalRoots.get(el);
  if (!root) {
    root = createRoot(el);
    modalRoots.set(el, root);
  }
  flushSync(() => {
    root.render(element);
  });
  return root;
}

export function mountCounselingConductForm(container, opts = {}) {
  return renderIntoModalNode(container, React.createElement(CounselingConductForm, opts));
}

export function mountCounselingRecordExtras(container, opts = {}) {
  return renderIntoModalNode(container, React.createElement(CounselingRecordExtras, opts));
}

export function mountCounselingEditForm(container, opts = {}) {
  return renderIntoModalNode(container, React.createElement(CounselingEditForm, opts));
}
