// KFD 교사용 상세 리포트의 전역 진입점.
// TeacherTestsView.jsx의 "생성"/"결과보기" 버튼은 둘 다 window.openKfdTeacherReport(testId)를
// 호출하는 단일 통합 콜백이다(TeacherTestsView.jsx 상단 주석 참고). 이 파일은 그 함수를 정의하고
// window에 노출한다. src/data/index.js가 이 파일을 import해야 아래 하단의 전역 할당이 실행된다
// (src/ui/kfd-module/mount.js가 자가 마운트하는 것과 동일한 패턴).
//
// 성격/종합분석/교우관계 등 다른 교사 보고서와 동일하게 #tab-content(여러 탭이 공유하는 노드,
// dom-root-registry.js 참고)에 마운트하는 전체 화면 방식이다 — 원래는 body-appended 모달로
// 만들었었는데, "닫기"를 눌러도 모달이 언마운트되지 않고 검사 기록 탭 뒤에 계속 남아있는
// 문제가 있었다(교우관계 리포트가 먼저 겪은 문제, src/ui/teacher-relationship/mount.js 주석
// 참고). #tab-content에 마운트하면 goBackToTestsTab()이 탭 내용을 다시 그리는 것만으로
// "닫기"가 그대로 작동한다.
//
// htp-classic.js의 triggerHTPAutoAnalysis/performAdvancedHTPAnalysis 흐름(기존 분석 있으면 재사용,
// 없으면 AI 호출 후 저장)을 참고했지만 코드는 복사하지 않고 새로 작성했다.
import React from 'react';
import { flushSync } from 'react-dom';
import { db, doc, getDoc, updateDoc } from '../../app/firebase.js';
import { fetchTestResult } from '../../data/test-results-repository.js';
import { callKfdGemini } from '../kfd-module/kfd-flow-logic.js';
import { generateKfdTeacherAnalysis } from './kfd-teacher-analysis.js';
import { KfdDetailReport } from './KfdDetailReport.jsx';
import { getOrCreateSharedRoot } from '../shared/dom-root-registry.js';

function getTabContentEl() {
  return document.getElementById('tab-content') || document.querySelector('.main-content') || document.body;
}

function renderView(node) {
  const root = getOrCreateSharedRoot(getTabContentEl());
  flushSync(() => root.render(node));
  if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'auto' });
}

// 보고서를 닫을 때 돌아갈 탭(없으면 검사 결과). 열 때마다 새로 정해 이전 값이 남지 않게 한다.
let returnTab = null;

function closeKfdTeacherReport() {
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
    { className: 'kfd-report-page' },
    React.createElement(
      'div',
      { className: 'kfd-report-card kfd-teacher-report-loading' },
      // .loading-spinner/.loading-sub-text는 css/01-foundation.css에 정의된 전역 로딩 애니메이션
      // 패턴(HTP 등 다른 AI 호출 대기 화면에서도 재사용 중)이다. 새로 만들지 않고 그대로 재사용.
      React.createElement('div', { className: 'loading-spinner' }),
      React.createElement('p', null, '🤖 AI가 가족 그림을 읽고 있어요…'),
      React.createElement(
        'p',
        { className: 'loading-sub-text' },
        '잠시만 기다려주세요 (최대 30초 정도 걸릴 수 있어요)'
      )
    )
  );
}

function ErrorOverlay({ message, onClose }) {
  return React.createElement(
    'div',
    { className: 'kfd-report-page' },
    React.createElement(
      'div',
      { className: 'kfd-report-card', style: { textAlign: 'center' } },
      React.createElement('p', null, message),
      React.createElement(
        'button',
        { type: 'button', className: 'btn btn-secondary', onClick: onClose },
        '목록으로'
      )
    )
  );
}

/**
 * 교사용 KFD 상세 리포트를 연다. 캐시된 teacherAnalysis가 있으면 즉시 보여주고(재생성 없음),
 * 없으면 AI 분석을 생성한 뒤 Firestore에 캐시하고 보여준다. 실패 시 에러 화면을 표시한다.
 */
export async function openKfdTeacherReport(testId, options = {}) {
  if (!testId) return;
  returnTab = options.returnTab || null;

  renderView(React.createElement(LoadingOverlay));

  const fsDeps = { db, doc, getDoc, updateDoc };

  try {
    const test = await fetchTestResult('kfd', testId, fsDeps);
    if (!test) {
      renderView(
        React.createElement(ErrorOverlay, {
          message: '검사 결과를 찾을 수 없습니다.',
          onClose: closeKfdTeacherReport,
        })
      );
      return;
    }

    const analysis = await generateKfdTeacherAnalysis(test, callKfdGemini, fsDeps);
    if (!analysis) {
      renderView(
        React.createElement(ErrorOverlay, {
          message: 'AI 분석 생성에 실패했습니다. 잠시 후 다시 시도해주세요.',
          onClose: closeKfdTeacherReport,
        })
      );
      return;
    }

    renderView(
      React.createElement(KfdDetailReport, { test, analysis, onClose: closeKfdTeacherReport })
    );
  } catch (error) {
    console.error('KFD 교사 리포트 열기 오류:', error);
    renderView(
      React.createElement(ErrorOverlay, {
        message: '리포트를 불러오는 중 오류가 발생했습니다.',
        onClose: closeKfdTeacherReport,
      })
    );
  }
}

if (typeof window !== 'undefined') {
  window.openKfdTeacherReport = openKfdTeacherReport;
}
