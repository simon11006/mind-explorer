// 교사용 '개별검사기록(학생용)' 탭의 React 마운트 진입점.
// 학생 상세 화면(students-detail-classic.js)이 그린 #tests-tab 안의 빈 자리에 붙는다.
// 그 화면은 학생을 바꿀 때마다 HTML을 통째로 다시 그려 자리(노드)도 새로 생기므로,
// 노드마다 루트를 하나씩 만든다(WeakMap이라 사라진 노드의 루트는 함께 정리된다).
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { fetchKfdTestHistory } from '../../data/kfd-repository.js';
import { queryPitrTestsByStudent } from '../../data/pitr-repository.js';
import { TeacherStudentTestHistory } from './TeacherStudentTestHistory.jsx';

const fsDeps = { db, collection, query, where, getDocs };
const roots = new WeakMap();

function toTime(test) {
  const time = new Date(test?.createdAt || test?.completedAt || test?.timestamp || test?.date || 0).getTime();
  return Number.isFinite(time) ? time : 0;
}

// 학생 번호가 문서마다 숫자/문자열로 섞여 저장돼 있어 두 형태를 모두 조회한다.
async function loadKfdTests(student, deps) {
  const variants = [student.number, String(student.number), Number(student.number)]
    .filter((v, i, list) => v !== '' && !Number.isNaN(v) && list.indexOf(v) === i);
  const byId = new Map();
  for (const number of variants) {
    const { tests } = await fetchKfdTestHistory({ ...student, number }, deps);
    (tests || []).forEach((test) => byId.set(test.id, test));
  }
  return [...byId.values()].sort((a, b) => toTime(b) - toTime(a));
}

async function loadPitrTests(student, deps) {
  const tests = await queryPitrTestsByStudent(student, deps);
  // 그림 없는 빈 문서(오류/중복 저장 잔재)는 제외 — 학생 화면·검사 결과 탭과 같은 규칙.
  return (tests || [])
    .filter((test) => test?.drawing?.pitr || test?.drawings?.pitr)
    .sort((a, b) => toTime(b) - toTime(a));
}

export async function loadStudentDrawingTests(student, deps = fsDeps) {
  const [kfd, pitr] = await Promise.all([
    loadKfdTests(student, deps).catch((error) => { console.error('KFD 기록 조회 오류:', error); return []; }),
    loadPitrTests(student, deps).catch((error) => { console.error('PITR 기록 조회 오류:', error); return []; }),
  ]);
  return { kfd, pitr };
}

export function mountTeacherStudentTestHistory(container, opts = {}) {
  const el = typeof container === 'string' ? document.getElementById(container) : container;
  if (!el) return null;
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  // 호출부가 그림 검사 기록을 이미 조회해 넘겼으면(drawingTests) 다시 조회하지 않는다.
  const props = opts.drawingTests ? opts : { loadDrawingTests: loadStudentDrawingTests, ...opts };
  flushSync(() => root.render(React.createElement(TeacherStudentTestHistory, props)));
  return root;
}

// 학생 상세 화면(classic)이 '검사완료' 숫자에 6종을 모두 넣을 수 있게 조회 함수를 내어 준다.
if (typeof window !== 'undefined') {
  window.loadStudentDrawingTests = loadStudentDrawingTests;
}
