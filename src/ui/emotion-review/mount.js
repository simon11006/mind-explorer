/*
 * 감정 복습하기 마운트. app-classic.js의 openModule switch를 건드리지 않는다
 * (클래식 래칫 — 축소 전용). KFD와 같이 완전 React 소유 모듈이라 화면 전환은
 * student-home/open-module.js의 openStudentModule이 맡고, 여기서는 내용만 그린다.
 */
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { AppState } from '../../app/app-classic.js';
import { emotionsForLevel, getDefaultLevel } from '../../data/emotion-catalog.js';
import { EmotionReview } from './EmotionReview.jsx';

const roots = new WeakMap();

function todayYmdLocal(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function studentKeyOf(user) {
  return [user?.school, user?.grade, user?.class, user?.number].map((part) => String(part ?? '')).join('_');
}

function EmotionReviewConnected({ onBack }) {
  const [emotions, setEmotions] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const user = AppState.currentUser || {};
      let level = getDefaultLevel(user.grade);
      try {
        if (typeof window.getClassEmotionLevel === 'function') {
          // effective-level 래퍼를 거치므로 학생이 개별로 배운 단어까지 함께 들어온다.
          level = await window.getClassEmotionLevel(user.school, user.grade, user.class);
        }
      } catch (error) {
        console.warn('감정 복습: 단계 조회 실패(학년 기본 단계 사용):', error);
      }
      if (!alive) return;
      setEmotions(emotionsForLevel(level));
    })();
    return () => { alive = false; };
  }, []);

  const user = AppState.currentUser || {};
  if (emotions === null) {
    return React.createElement(
      'div',
      { className: 'erv-root' },
      React.createElement('p', { className: 'erv-subtitle' }, '복습할 감정을 고르는 중...'),
    );
  }

  return React.createElement(EmotionReview, {
    emotions,
    studentKey: studentKeyOf(user),
    todayYmd: todayYmdLocal(),
    onBack,
  });
}

export function mountEmotionReview(container = 'emotion-review-module', opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountEmotionReview: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  flushSync(() => {
    root.render(React.createElement(EmotionReviewConnected, opts));
  });
  return root;
}
