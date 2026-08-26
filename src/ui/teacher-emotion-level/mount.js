import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { TeacherEmotionLevelControl } from './TeacherEmotionLevelControl.jsx';
import { AppState } from '../../app/app-classic.js';
import { db, doc, collection, query, where, getDoc, getDocs, setDoc } from '../../app/firebase.js';
import { queryStudents } from '../../data/students-repository.js';
import {
  summarizeClassProgressByLevel,
  summarizeClassProgressWithRoster,
} from '../../data/emotion-learning-progress.js';
import {
  fetchClassEmotionInfo,
  saveClassEmotionCurriculum,
} from '../../data/class-settings-repository.js';
import { fetchClassEmotionWordProgress } from '../../data/emotion-word-progress-repository.js';

const roots = new WeakMap();
const fsDeps = { db, doc, getDoc, setDoc };
const queryDeps = { db, collection, query, where, getDocs };

function TeacherEmotionLevelControlConnected(props) {
  const [lockCompass, setLockCompass] = useState(false);
  // 단계별 미완료 명단은 학급이 몇 단계부터 시작했는지를 알아야 계산할 수 있다.
  const [startLevel, setStartLevel] = useState(1);
  const [saving, setSaving] = useState(false);
  const [roster, setRoster] = useState(null);
  const [progressDocs, setProgressDocs] = useState(null);
  const [wordDocs, setWordDocs] = useState(null);

  // 교사가 단계를 올린 직후에도 명단이 옛 조회 결과로 남지 않도록 level이 바뀌면 다시 읽는다.
  useEffect(() => {
    let alive = true;
    const user = AppState.currentUser || {};
    if (!user.school || !user.grade || !user.class) return undefined;
    fetchClassEmotionInfo(user, fsDeps)
      .then((info) => {
        if (!alive) return;
        setStartLevel(info.startLevel || 1);
        setLockCompass(info.lockCompass === true);
      })
      .catch((error) => console.warn('감정 시작 방식 조회 실패(기존 운영 사용):', error));
    // 미완료 학생을 가려내려면 학급 명단이 필요하다. classic(main-classic.js)은 축소 전용이라
    // 그쪽에 조회를 추가하지 않고 여기서 직접 가져온다.
    Promise.all([
      queryStudents([
        ['school', '==', user.school],
        ['grade', '==', String(user.grade)],
        ['class', '==', String(user.class)],
      ], queryDeps),
      // 진도 문서는 classic이 이미 window에 노출한 조회기를 그대로 쓴다(중복 구현 방지).
      typeof window.getClassEmotionLearningProgress === 'function'
        ? window.getClassEmotionLearningProgress(user.school, user.grade, user.class)
        : Promise.resolve([]),
      // 단어 진도까지 있어야 "아직 못 마침"이 아니라 "3/7 배우는 중"으로 보인다.
      fetchClassEmotionWordProgress(user, queryDeps).catch(() => []),
    ])
      .then(([list, docs, words]) => {
        if (!alive) return;
        setRoster(list);
        setProgressDocs(docs || []);
        setWordDocs(words || []);
      })
      .catch((error) => console.warn('학급 명단/진도 조회 실패(미완료 명단 생략):', error));
    return () => { alive = false; };
  }, [props.level]);

  // 2026-08-26: 되돌릴 수 없던 '모드' 저장 대신, 교사가 언제든 바꾸는 두 값을 저장한다.
  async function changeCurriculum(next) {
    const user = AppState.currentUser || {};
    if (!user.school || !user.grade || !user.class || saving) return;
    const nextStart = Math.max(1, parseInt(next?.startLevel, 10) || 1);
    const nextLock = Boolean(next?.lockCompass);
    setSaving(true);
    try {
      const saved = await saveClassEmotionCurriculum(
        { ...user, startLevel: nextStart, lockCompass: nextLock },
        fsDeps,
      );
      setStartLevel(saved.startLevel);
      setLockCompass(saved.lockCompass);
      window.showNotification?.(
        `학습 시작 단계 ${saved.startLevel}단계 · 나침반 잠금 ${saved.lockCompass ? '켬' : '끔'}으로 저장했습니다.`,
        'success',
      );
    } catch (error) {
      console.error('감정 학습 설정 저장 실패:', error);
      window.showNotification?.('감정 학습 설정을 저장하지 못했습니다.', 'error');
    } finally {
      setSaving(false);
    }
  }

  // 명단과 진도 문서가 모두 있을 때만 미완료 명단을 계산한다. 하나라도 없으면 기존
  // 완료 인원 요약(props.progressSummary)만 그대로 쓴다.
  const rosterProgress = roster && progressDocs
    ? summarizeClassProgressWithRoster(roster, progressDocs, props.level)
    : null;
  // 3단계 학급에 1단계도 못 끝낸 학생이 섞여 있으면 한 덩어리 명단으로는 못 챙긴다 —
  // 학생이 지금 실제로 배우고 있는 단계별로 갈라서 보여준다(2026-08-25 요청).
  const levelProgress = roster && progressDocs
    ? summarizeClassProgressByLevel(roster, progressDocs, {
      startLevel, currentLevel: props.level, wordDocs,
    })
    : null;

  return React.createElement(TeacherEmotionLevelControl, {
    ...props,
    curriculumSaving: saving,
    onCurriculumChange: changeCurriculum,
    startLevel,
    lockCompass,
    rosterProgress,
    levelProgress,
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
