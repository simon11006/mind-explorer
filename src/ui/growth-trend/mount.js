import React from 'react';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';
import { GrowthTrendManaged } from './GrowthTrendManaged.jsx';

// #tab-content는 today/students/tests/analysis 등 여러 교사 탭이 공유하는 노드라
// createRoot를 노드당 한 번만 호출하는 공유 레지스트리를 써야 한다(dom-root-registry.js
// 주석 참고). 이 모듈만 별도 WeakMap을 쓰면 같은 노드에 createRoot가 두 번 호출되어
// "You are calling ReactDOMClient.createRoot() on a container that has already been
// passed to createRoot() before" 경고와 함께 두 루트가 같은 DOM을 두고 충돌한다
// (라이브 테스트로 발견).
//
// Phase P 완료(2026-07-05): 데이터 로드/스코프/서브탭 상태를 전부 GrowthTrendManaged가
// 소유한다. opts는 이제 { isAdminMode, teacherInfo }만 필요.
export function mountGrowthTrend(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountGrowthTrend: container not found:', container);
    return null;
  }
  const root = getOrCreateSharedRoot(el);
  // 관리자 필터 적용은 탭을 다시 마운트해 현재 화면을 새로고침한다. 그때도
  // 헤더에서 확정한 학교 범위를 보존해야 초기 데이터 로드가 같은 학교를 사용한다.
  const adminFilters = opts.adminFilters ?? window.TeacherDashboard?.filters ?? {};
  root.render(React.createElement(GrowthTrendManaged, { ...opts, adminFilters }));
  return root;
}
