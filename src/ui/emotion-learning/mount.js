// 감정 학습하기 island 마운트 진입점.
// 클래식 스크립트(학생 대시보드)가 window.mountEmotionLearning(container, opts)로 호출한다.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { EmotionLearning } from './EmotionLearning.jsx';
import { EmotionLearningShell } from './EmotionLearningShell.jsx';

// 컨테이너별 root 재사용(중복 createRoot 경고 방지).
const roots = new WeakMap();
// 마운트마다 증가하는 key — 같은 컨테이너에 다시 렌더해도 React가 새 인스턴스로 보고
// 내부 상태(둘러보기/퀴즈/결과 뷰)를 초기화한다. (정적 #emotion-learning-mount 재사용 대비)
let mountSeq = 0;

export function mountEmotionLearningShell(container = 'emotion-learning-module') {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountEmotionLearningShell: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(EmotionLearningShell));
  });
  return root;
}

export function mountEmotionLearning(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountEmotionLearning: 컨테이너를 찾을 수 없습니다:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  root.render(React.createElement(EmotionLearning, { key: ++mountSeq, ...opts }));
  return root;
}

if (typeof window !== 'undefined' && window.document) {
  mountEmotionLearningShell();
}
