// 교우관계 교사용 보고서 모달의 React 마운트 진입점.
// relationship-classic.js(데이터 조회·AI 생성·캐시 저장 담당, 이미 검증된 로직은 그대로 둠)가
// 결과를 다 갖춘 뒤 window.renderRelationshipReportModal(props)를 호출해 화면만 그리게 한다.
// KFD 교사 리포트(src/ui/teacher-kfd/mount.js)의 모달 마운트 패턴을 그대로 따른다.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { RelationshipDetailReport } from './RelationshipDetailReport.jsx';

const MODAL_CONTAINER_ID = 'relationship-teacher-report-root';
let cachedRoot = null;

function getRoot() {
  let el = document.getElementById(MODAL_CONTAINER_ID);
  if (!el) {
    el = document.createElement('div');
    el.id = MODAL_CONTAINER_ID;
    document.body.appendChild(el);
  }
  if (!cachedRoot) {
    cachedRoot = createRoot(el);
  }
  return cachedRoot;
}

function renderModal(node) {
  flushSync(() => getRoot().render(node));
}

export function closeRelationshipReportModal() {
  // null 렌더 = 모달 언마운트(빈 화면). 루트 자체는 재사용을 위해 유지한다.
  renderModal(null);
}

export function renderRelationshipReportModal(props) {
  renderModal(React.createElement(RelationshipDetailReport, { ...props, onClose: props.onClose || closeRelationshipReportModal }));
}

if (typeof window !== 'undefined') {
  window.renderRelationshipReportModal = renderRelationshipReportModal;
  window.closeRelationshipReportModal = closeRelationshipReportModal;
}
