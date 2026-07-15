// 교우관계 교사용 보고서의 React 마운트 진입점.
// relationship-classic.js(데이터 조회·AI 생성·캐시 저장 담당, 이미 검증된 로직은 그대로 둠)가
// 결과를 다 갖춘 뒤 window.renderRelationshipReportModal(props)를 호출해 화면만 그리게 한다.
//
// 성격/종합분석 등 다른 교사 보고서와 동일하게 #tab-content(여러 탭이 공유하는 노드,
// dom-root-registry.js 참고)에 마운트하는 전체 화면 방식이다 — 처음엔 KFD 교사 리포트
// (src/ui/teacher-kfd/mount.js)를 따라 body-appended 모달로 만들었는데, "닫기"를 누르면
// classic의 goBackFromRelationshipReport()가 탭 내용만 되돌리고(원래 그 용도) 모달 자체는
// 언마운트하지 않아 안 닫히는 버그가 있었다. #tab-content에 마운트하면 같은 함수가 그대로
// "닫기"로 작동한다(탭 전환 = 다른 컴포넌트가 이 공유 루트를 다시 렌더).
import React from 'react';
import { flushSync } from 'react-dom';
import { RelationshipDetailReport } from './RelationshipDetailReport.jsx';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';

export function renderRelationshipReportModal(props) {
  const el = document.getElementById('tab-content') || document.querySelector('.main-content') || document.body;
  const root = getOrCreateSharedRoot(el);
  flushSync(() => {
    root.render(React.createElement(RelationshipDetailReport, props));
  });
  if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'auto' });
}

if (typeof window !== 'undefined') {
  window.renderRelationshipReportModal = renderRelationshipReportModal;
}
