import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { TeacherEmotionLevelControl } from './TeacherEmotionLevelControl.jsx';
import { AppState } from '../../app/app-classic.js';
import { db, doc, getDoc, setDoc } from '../../app/firebase.js';
import {
  fetchClassEmotionInfo,
  saveClassEmotionCurriculumMode,
} from '../../data/class-settings-repository.js';
import { EMOTION_CURRICULUM_MODES } from '../../data/class-settings.js';

const roots = new WeakMap();
const fsDeps = { db, doc, getDoc, setDoc };

function TeacherEmotionLevelControlConnected(props) {
  const [mode, setMode] = useState(EMOTION_CURRICULUM_MODES.LEGACY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    const user = AppState.currentUser || {};
    if (!user.school || !user.grade || !user.class) return undefined;
    fetchClassEmotionInfo(user, fsDeps)
      .then((info) => { if (alive) setMode(info.curriculumMode); })
      .catch((error) => console.warn('감정 시작 방식 조회 실패(기존 운영 사용):', error));
    return () => { alive = false; };
  }, []);

  async function changeMode(nextMode) {
    const user = AppState.currentUser || {};
    if (!user.school || !user.grade || !user.class || saving) return;
    setSaving(true);
    try {
      const saved = await saveClassEmotionCurriculumMode({ ...user, mode: nextMode }, fsDeps);
      setMode(saved);
      window.showNotification?.(
        saved === EMOTION_CURRICULUM_MODES.PREPARING
          ? '1단계 기본 감정 준비 학습을 시작했습니다.'
          : '학급의 감정 1단계를 시작했습니다.',
        'success',
      );
    } catch (error) {
      console.error('감정 시작 방식 저장 실패:', error);
      window.showNotification?.('감정 시작 방식을 저장하지 못했습니다.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return React.createElement(TeacherEmotionLevelControl, {
    ...props,
    curriculumMode: mode,
    curriculumSaving: saving,
    onCurriculumModeChange: changeMode,
  });
}

export function mountTeacherEmotionLevelControl(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) {
    console.warn('mountTeacherEmotionLevelControl: container not found:', container);
    return null;
  }

  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }

  flushSync(() => {
    root.render(React.createElement(TeacherEmotionLevelControlConnected, opts));
  });

  return root;
}
