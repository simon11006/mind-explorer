import React from 'react';
import { createRoot } from 'react-dom/client';
import { EmotionGrid } from './EmotionGrid.jsx';
import { AppState } from '../../app/app-classic.js';

const roots = new WeakMap();

/*
 * 잠금 안내에 쓸 학급 감정 단계를 구한다.
 *
 * 왜 여기서 구하나: 호출부(emotion-module-classic.js)는 축소 전용 파일이라 인자를 추가할 수
 * 없다. 대신 그 파일이 이미 쓰고 있는 전역 window.getClassEmotionLevel을 여기서 한 번 더
 * 읽는다. 이 전역은 effective-level.js가 감싸 학생 본인 학급이면 접근 정보를 돌려주므로,
 * 숫자로 변환하면 그 학생에게 적용되는 단계가 된다.
 *
 * 잠금 화면은 배울 단계를 알려주는 안내문일 뿐이라, 값을 못 구하면 조용히 1단계로 둔다
 * (예전 하드코딩과 같은 값이므로 최악의 경우에도 이전과 동일하다).
 */
async function resolveLockLevel() {
  try {
    const user = AppState?.currentUser;
    if (!user || user.isTeacher || user.isAdmin) return null;
    if (typeof window.getClassEmotionLevel !== 'function') return null;
    const access = await window.getClassEmotionLevel(user.school, user.grade, user.class);
    const level = parseInt(Number(access), 10);
    return Number.isFinite(level) && level >= 1 ? level : null;
  } catch (error) {
    console.warn('감정 잠금 안내 단계 조회 실패(1단계로 표시):', error);
    return null;
  }
}

export function mountEmotionGrid(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountEmotionGrid: container not found:', container);
    return null;
  }
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  root.render(React.createElement(EmotionGrid, opts));

  // 잠금 화면일 때만 단계를 조회해 문구를 고쳐 그린다(감정이 있으면 잠금 화면이 아니다).
  const locked = !Array.isArray(opts.emotions) || opts.emotions.length === 0;
  if (locked && opts.lockLevel === undefined) {
    resolveLockLevel().then((lockLevel) => {
      if (!lockLevel || roots.get(el) !== root) return;
      root.render(React.createElement(EmotionGrid, { ...opts, lockLevel }));
    });
  }

  return root;
}
