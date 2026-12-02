/*
 * 체험 모드 화면 제어.
 *  1) 로그인: 체험용 계정 정보를 로그인 폼에 넣고 실제 제출 이벤트를 보낸다 → 앱의 정상 로그인
 *     코드가 가짜 DB를 상대로 그대로 돈다(체험 전용 로그인 경로를 따로 만들지 않는다).
 *  2) 로그인되는 동안은 "체험 준비 중" 가림막으로 로그인 폼이 비치지 않게 한다.
 *  3) 로그인 뒤에는 하단 표시줄과, 역할별 첫 안내를 한 번 보여준다.
 * 체험 모드가 아니면 아무것도 하지 않는다.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { switchDemoRole, exitDemo } from '../../app/demo/demo-mode.js';
import { DEMO_SCHOOL, DEMO_GRADE, DEMO_CLASS, DEMO_TEACHER, DEMO_STUDENT_NUMBER, DEMO_STUDENT_PASSWORD } from '../../app/demo/demo-seed.js';
import { DemoBar } from './DemoBar.jsx';
import { DemoGuide } from './DemoGuide.jsx';
import { fetchDemoAiStatus } from '../../app/demo/demo-live-ai.js';
import './demo.css';

const DASHBOARD_ID = { teacher: 'teacher-dashboard', student: 'student-dashboard' };
const GUIDE_SEEN_KEY = 'mte-demo-guide-seen';

function isShown(id) {
  const el = document.getElementById(id);
  if (!el || el.classList.contains('hidden')) return false;
  return getComputedStyle(el).display !== 'none';
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function ensureSelectValue(select, value, label) {
  if (!select) return;
  if (![...select.options].some((o) => o.value === value)) select.add(new Option(label, value));
  select.value = value;
}

// 값만 넣고 change 이벤트는 보내지 않는다 — 학년/반을 바꾸면 앱이 반·번호 목록을 다시
// 불러오며 선택을 초기화하기 때문. 로그인 처리 함수는 입력칸의 value만 읽는다.
function fillAndSubmit(role) {
  if (role === 'teacher') {
    const form = document.getElementById('teacher-login-form');
    if (!form) return false;
    document.getElementById('teacherId').value = DEMO_TEACHER.id;
    document.getElementById('teacherPassword').value = DEMO_TEACHER.password;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    return true;
  }
  const form = document.getElementById('student-login-form');
  if (!form) return false;
  document.getElementById('studentSchool').value = DEMO_SCHOOL;
  ensureSelectValue(document.getElementById('studentGrade'), DEMO_GRADE, `${DEMO_GRADE}학년`);
  ensureSelectValue(document.getElementById('studentClass'), DEMO_CLASS, `${DEMO_CLASS}반`);
  ensureSelectValue(document.getElementById('studentNumber'), String(DEMO_STUDENT_NUMBER), `${DEMO_STUDENT_NUMBER}번`);
  document.getElementById('studentPassword').value = DEMO_STUDENT_PASSWORD;
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  return true;
}

async function autoLogin(role) {
  const target = DASHBOARD_ID[role];
  // 앱이 저장된 체험 세션을 복원하는 중일 수 있으니 잠깐 기다린다.
  for (let i = 0; i < 20; i++) {
    if (isShown(target)) return true;
    if (isShown('login-screen') && i >= 4) break;
    await sleep(250);
  }
  // 로그인 폼 이벤트가 연결되기 전에 보냈을 수 있으니 몇 번 재시도한다.
  for (let attempt = 0; attempt < 5; attempt++) {
    if (isShown(target)) return true;
    fillAndSubmit(role);
    for (let i = 0; i < 16; i++) {
      await sleep(250);
      if (isShown(target)) return true;
    }
  }
  return isShown(target);
}

function readGuideSeen(role) {
  try { return localStorage.getItem(`${GUIDE_SEEN_KEY}:${role}`) === '1'; } catch (_) { return false; }
}
function writeGuideSeen(role) {
  try { localStorage.setItem(`${GUIDE_SEEN_KEY}:${role}`, '1'); } catch (_) { /* 무시 */ }
}

export function DemoRoot({ role, login = autoLogin, onExit = exitDemo, watchIntervalMs = 800, loadAiStatus = fetchDemoAiStatus }) {
  const [phase, setPhase] = useState('loading'); // loading | ready | failed
  const [guideOpen, setGuideOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState('실제 AI 연결 확인 중');

  useEffect(() => {
    let cancelled = false;
    loadAiStatus().then((state) => {
      if (!cancelled) setAiStatus(state.status === 'ready' ? `실제 AI · ${state.model}` : '관리자 AI 설정이 필요해요');
    }).catch(() => { if (!cancelled) setAiStatus('실제 AI 연결을 확인하지 못했어요'); });
    const onError = (event) => setAiStatus(event.detail);
    window.addEventListener('mte-demo-ai-error', onError);
    return () => { cancelled = true; window.removeEventListener('mte-demo-ai-error', onError); };
  }, [loadAiStatus]);

  useEffect(() => {
    let cancelled = false;
    login(role).then((ok) => {
      if (cancelled) return;
      setPhase(ok ? 'ready' : 'failed');
      if (ok && !readGuideSeen(role)) setGuideOpen(true);
    });
    return () => { cancelled = true; };
  }, [role, login]);

  // 체험 중 앱의 '로그아웃'을 누르면 로그인 화면이 뜬다. 체험 표시줄만 남은 어정쩡한
  // 상태가 되지 않도록, 체험 중 로그아웃은 '체험 끝내기'로 처리한다.
  useEffect(() => {
    if (phase !== 'ready') return undefined;
    const timer = setInterval(() => {
      if (isShown('login-screen')) {
        clearInterval(timer);
        onExit();
      }
    }, watchIntervalMs);
    return () => clearInterval(timer);
  }, [phase, onExit, watchIntervalMs]);

  const closeGuide = useCallback(() => {
    writeGuideSeen(role);
    setGuideOpen(false);
  }, [role]);

  return (
    <>
      {phase === 'loading' ? (
        <div className="mte-demo-loading" role="status" aria-live="polite">
          <div className="mte-demo-loading__card">
            <div className="mte-demo-loading__spinner" aria-hidden="true" />
            <strong>체험 교실을 준비하고 있어요</strong>
            <span>{role === 'teacher' ? '김하늘 선생님의 4학년 2반으로 들어가는 중…' : '이서연 학생으로 들어가는 중…'}</span>
          </div>
        </div>
      ) : null}
      {phase === 'failed' ? (
        <div className="mte-demo-loading" role="alert">
          <div className="mte-demo-loading__card">
            <strong>체험 교실에 들어가지 못했어요</strong>
            <span>새로고침하거나 체험을 다시 시작해 주세요.</span>
            <button type="button" className="mte-demo-guide__start" onClick={() => onExit()}>처음 화면으로</button>
          </div>
        </div>
      ) : null}
      {phase !== 'loading' ? (
        <DemoBar
          role={role}
          aiStatus={aiStatus}
          onSwitchRole={() => switchDemoRole(role === 'teacher' ? 'student' : 'teacher')}
          onShowGuide={() => setGuideOpen(true)}
          onExit={() => onExit()}
        />
      ) : null}
      {guideOpen ? <DemoGuide role={role} onClose={closeGuide} /> : null}
    </>
  );
}
