// 감정 학습하기 island 마운트 진입점.
// 클래식 스크립트(학생 대시보드)가 window.mountEmotionLearning(container, opts)로 호출한다.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { EmotionLearning } from './EmotionLearning.jsx';

// 컨테이너별 root 재사용(중복 createRoot 경고 방지).
const roots = new WeakMap();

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
  root.render(React.createElement(EmotionLearning, opts));
  return root;
}
