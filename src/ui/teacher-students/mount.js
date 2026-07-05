import React from 'react';
import { flushSync } from 'react-dom';
import { TeacherStudentsView, TeacherStudentsViewManaged } from './TeacherStudentsView.jsx';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';

// teacher/t-students-main.js의 renderStudentsTab()은 학생 추가/삭제/대량등록 후 다시 호출되어
// "항상 최신 목록을 새로 받아온다"는 게 기존 동작이었다. Managed 경로는 useEffect 의존성이
// 같은 값(school/grade/class)이면 재마운트해도 재요청을 안 하므로, 매 classic 호출마다
// key를 바꿔 강제로 새 컴포넌트 인스턴스를 만들어 그 "항상 새로 불러온다" 동작을 보존한다.
let managedMountCounter = 0;

// #tab-content는 today/tests/students/counseling/resource-share 탭이 전부 공유하는 노드라
// createRoot를 노드당 한 번만 호출하는 공유 레지스트리를 쓴다(dom-root-registry.js 주석 참고).
export function mountTeacherStudentsView(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherStudentsView: container not found:', container);
    return null;
  }
  const root = getOrCreateSharedRoot(el);
  const Component = opts.teacherInfo ? TeacherStudentsViewManaged : TeacherStudentsView;
  const key = opts.teacherInfo ? `students-${++managedMountCounter}` : undefined;
  flushSync(() => {
    root.render(React.createElement(Component, { ...opts, key }));
  });
  return root;
}

// teacher/t-main.js의 renderStudentsTab() 이전 — 학생 관리 탭 진입 시 호출.
// TeacherDashboard(전역 상태)에서 school/grade/class를 해석해 필터 미완성이면 안내 화면을,
// 완성이면 useTeacherStudentsData가 소유하는 관리형 화면을 마운트한다.
// contentArea 생략 시 #tab-content를 직접 찾는다 — app.js/teacher/t-students-detail.js가
// window.renderStudentsTab()을 인자 없이 호출하는 기존 동작을 그대로 유지하기 위함.
export function mountTeacherStudentsViewForTab(contentArea = document.getElementById('tab-content')) {
  const teacherInfo = window.TeacherDashboard?.teacherInfo || window.AppState?.currentUser || {};
  const isAdminMode = !!window.TeacherDashboard?.isAdminMode;
  const filters = isAdminMode ? (window.TeacherDashboard?.filters || {}) : {};

  const school = isAdminMode ? (filters.school || teacherInfo.school || '') : (teacherInfo.school || '');
  const grade = isAdminMode ? (filters.grade || teacherInfo.grade || '') : (teacherInfo.grade || '');
  const classNum = isAdminMode ? (filters.class || teacherInfo.class || '') : (teacherInfo.class || '');

  if (isAdminMode && (!school || !grade || !classNum)) {
    return mountTeacherStudentsView(contentArea, { needsFilter: true });
  }

  return mountTeacherStudentsView(contentArea, {
    teacherInfo: { school, grade, class: classNum },
    isAdminMode,
  });
}
