import React, { useEffect, useState } from 'react';
import { testCollections } from '../../data/collections.js';
import { useAppState } from '../../app/AppStateContext.jsx';
import { AppState } from '../../app/app-classic.js';

// app-classic.js의 setAppScreenState(비export, 488-499행)+notifyAppStateChange(비export, 473-486행)의
// 실제 동작을 그대로 복제한다. app-classic.js는 클래식 래칫으로 수정 금지(export 추가도 불가)라서
// 여기서 로컬로 재현 — window.setAppScreenState는 실제로 존재한 적이 없다(항상 undefined였음).
function setKfdScreenState(screenId, options = {}) {
  if (!screenId) return false;

  AppState.previousScreen = AppState.currentScreen;
  AppState.currentScreen = screenId;

  if (Object.prototype.hasOwnProperty.call(options, 'currentModule')) {
    AppState.currentModule = options.currentModule;
  }

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('maum:app-state-change', {
      detail: {
        reason: 'screen-state',
        currentScreen: AppState.currentScreen,
        previousScreen: AppState.previousScreen,
        currentModule: AppState.currentModule,
        userType: AppState.userType,
        isAuthenticated: Boolean(AppState.currentUser),
      },
    }));
  }

  return true;
}

function ModuleCard({ collection }) {
  const { icon, i18nKey, title, description, screenId } = collection.ui;

  function handleClick() {
    if (typeof window === 'undefined') return;

    if (collection.id === 'kfd') {
      // KFD는 완전히 React 소유 모듈이라 classic openModule()의 switch(module) 초기화
      // 단계가 필요 없다 — 그 switch에 'kfd' case가 없어 "알 수 없는 모듈" 콘솔 에러만
      // 남긴다(기능은 깨지지 않음, 2026-07-08 라이브 스모크에서 확인). app-classic.js는
      // 건드리지 않고, openModule()의 화면 전환 부분(모든 모듈에 공통, app-classic.js
      // 2947-2989행)만 동일한 전역 함수/DOM 규약을 재사용해 재현한다.
      if (window.isModuleOpening) return;
      window.isModuleOpening = true;
      window.isTeacherViewMode = false;
      setKfdScreenState(`${collection.id}-module`, { currentModule: collection.id });
      window.scrollTo({ top: 0, behavior: 'auto' });

      document.querySelectorAll('.screen, .module-screen').forEach((el) => {
        el.classList.add('hidden');
        el.style.display = 'none';
      });

      const target = document.getElementById(`${collection.id}-module`);
      if (target) {
        target.classList.remove('hidden');
        target.style.display = 'block';
        window.requestAnimationFrame?.(() => {
          window.scrollTo({ top: 0, behavior: 'auto' });
        });
      }

      // classic openModule()의 switch(module)에는 'kfd' case가 없어 default 분기로
      // 빠지는데, 그 분기가 하는 유일한 실질 동작은 isModuleOpening 플래그 해제다
      // (app-classic.js 3150-3154행). 여기서도 동일하게 해제한다.
      window.isModuleOpening = false;
      return;
    }

    if (typeof window.openModule === 'function') {
      window.openModule(collection.id);
    }
  }

  return (
    <div
      className="module-card"
      data-module={collection.id}
      data-screen={screenId}
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
    >
      <div className="module-icon">{icon}</div>
      <h2 data-i18n={`modules.${i18nKey}.title`}>{title}</h2>
      <p data-i18n={`modules.${i18nKey}.description`}>{description}</p>
    </div>
  );
}

function useKoreanDate() {
  const [dateStr, setDateStr] = useState('');

  useEffect(() => {
    function format() {
      if (typeof window !== 'undefined' && window.I18n?.formatDate) {
        return window.I18n.formatDate(new Date());
      }
      const today = new Date();
      const days = ['일', '월', '화', '수', '목', '금', '토'];
      return `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일 ${days[today.getDay()]}요일`;
    }

    setDateStr(format());

    const id = window.setInterval(() => setDateStr(format()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  return dateStr;
}

export function StudentDashboardShell() {
  const { currentUser } = useAppState();
  const dateStr = useKoreanDate();

  const name = currentUser?.name || '학생';
  const grade = currentUser?.grade;
  const cls = currentUser?.class;
  const number = currentUser?.number;

  let greeting = `안녕하세요, ${name}님!`;
  let studentInfo = grade ? `${grade}학년 ${cls}반 ${number}번` : '';

  if (typeof window !== 'undefined' && typeof window.t === 'function') {
    try {
      greeting = window.t('dashboard.greeting', { name });
      if (grade) {
        studentInfo = window.t('dashboard.studentInfo', { grade, class: cls, number });
      }
    } catch (_) {
      // fall through to defaults
    }
  }

  return (
    <>
      <header className="app-shell__student-header">
        <h1 id="dashboard-greeting">{greeting}</h1>
        <p id="student-info">{studentInfo}</p>
        <p id="current-date">{dateStr}</p>
      </header>
      <div className="main-content">
        <div className="modules-grid" data-react-rendered="true">
          {testCollections.map((c) => <ModuleCard key={c.id} collection={c} />)}
          <ModuleCard key="emotion-learning" collection={{
            id: 'emotion-learning',
            ui: { icon: '📚', i18nKey: 'emotionLearning', screenId: 'emotion-learning', title: '감정 학습하기', description: '감정 단어를 배워봐요' },
          }} />
        </div>
      </div>
      <div className="dashboard-footer">
        <button id="student-profile-btn" className="btn" data-i18n="dashboard.myRecords" type="button">
          내 기록 보기
        </button>
        <button id="student-dashboard-logout-btn" className="btn btn-secondary" data-i18n="dashboard.logout" type="button">
          로그아웃
        </button>
      </div>
    </>
  );
}

export function mountStudentDashboardShellLegacyCompat(el) {
  if (!el) return false;
  const nameEl = el.querySelector('#student-name') || el.querySelector('[id="student-name"]');
  return nameEl ? nameEl.hasAttribute('data-react-rendered') : false;
}
