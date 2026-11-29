// PITR 교사용 리포트의 React 마운트 진입점.
// 성격/종합분석/교우관계 등 다른 교사 보고서와 동일하게 #tab-content(여러 탭이 공유하는
// 노드, dom-root-registry.js 참고)에 마운트하는 전체 화면 방식이다 — 처음엔 KFD 교사 리포트를
// 따라 body-appended 모달로 만들었는데, "닫기"를 눌러도 모달 자체가 언마운트되지 않고 검사
// 기록 탭 뒤에 계속 남아있는 문제가 있었다(교우관계 리포트가 먼저 겪은 문제,
// src/ui/teacher-relationship/mount.js 주석 참고). #tab-content에 마운트하면 goBackToTestsTab()이
// 탭 내용을 다시 그리는 것만으로 "닫기"가 그대로 작동한다.
import React from 'react';
import { flushSync } from 'react-dom';
import { db, doc, getDoc, updateDoc } from '../../app/firebase.js';
import { fetchTestResult } from '../../data/test-results-repository.js';
import { callPitrGemini } from '../pitr-module/pitr-flow-logic.js';
import { generatePitrTeacherAnalysis } from './pitr-teacher-analysis.js';
import { PitrTeacherReport } from './PitrTeacherReport.jsx';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';

function getTabContentEl() {
  return document.getElementById('tab-content') || document.querySelector('.main-content') || document.body;
}

function render(node) {
  const root = getOrCreateSharedRoot(getTabContentEl());
  flushSync(() => root.render(node));
  if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'auto' });
}

// 보고서를 닫을 때 돌아갈 탭(없으면 검사 결과). 열 때마다 새로 정해 이전 값이 남지 않게 한다.
let returnTab = null;

export function closePitrTeacherReport() {
  if (returnTab && typeof window.TeacherDashboard?.showTab === 'function') {
    const tab = returnTab;
    returnTab = null;
    window.TeacherDashboard.showTab(tab);
    return;
  }
  if (typeof window.goBackToTestsTab === 'function') {
    window.goBackToTestsTab();
  } else if (typeof window.showTestsOverview === 'function') {
    window.showTestsOverview();
  }
}

function LoadingOverlay() {
  return React.createElement(
    'div',
    { className: 'pitr-report-page' },
    React.createElement(
      'div',
      { className: 'pitr-report-card', style: { textAlign: 'center' } },
      React.createElement('div', { className: 'loading-spinner' }),
      React.createElement('p', null, '☔ AI가 빗속의 사람 그림을 분석하고 있어요…')
    )
  );
}

function ErrorOverlay({ message }) {
  return React.createElement(
    'div',
    { className: 'pitr-report-page' },
    React.createElement(
      'div',
      { className: 'pitr-report-card', style: { textAlign: 'center' } },
      React.createElement('p', null, message),
      React.createElement('button', { type: 'button', className: 'btn btn-secondary', onClick: closePitrTeacherReport }, '목록으로')
    )
  );
}

export async function openPitrTeacherReport(testId, options = {}) {
  if (!testId) return;
  returnTab = options.returnTab || null;
  render(React.createElement(LoadingOverlay));
  const fsDeps = { db, doc, getDoc, updateDoc };
  try {
    const test = await fetchTestResult('pitr', testId, fsDeps);
    if (!test) {
      render(React.createElement(ErrorOverlay, { message: '검사 결과를 찾을 수 없습니다.' }));
      return;
    }
    const analysis = await generatePitrTeacherAnalysis(test, callPitrGemini, fsDeps);
    if (!analysis) {
      render(React.createElement(ErrorOverlay, { message: '교사용 보고서를 생성하지 못했습니다. 잠시 후 다시 시도해주세요.' }));
      return;
    }
    render(React.createElement(PitrTeacherReport, { test, analysis, onClose: closePitrTeacherReport }));
  } catch (error) {
    console.error('PITR 교사용 보고서 열기 오류:', error);
    render(React.createElement(ErrorOverlay, { message: '교사용 보고서를 불러오는 중 오류가 발생했습니다.' }));
  }
}

if (typeof window !== 'undefined') {
  window.openPitrTeacherReport = openPitrTeacherReport;
}
