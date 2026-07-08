import React, { useEffect, useState } from 'react';
import { testCollections } from '../../data/collections.js';
import { useAppState } from '../../app/AppStateContext.jsx';
import { AppState } from '../../app/app-classic.js';

// app-classic.js의 setAppScreenState(비export, 488-499행)+notifyAppStateChange(비export, 473-486행)의
// 실제 동작을 그대로 복제한다. app-classic.js는 클래식 래칫으로 수정 금지(export 추가도 불가)라서
// 여기서 로컬로 재현 — window.setAppScreenState는 실제로 존재한 적이 없다(항상 undefined였음).
// student-dashboard-classic.js(수정 금지, -classic 파일)의 updateStudentDashboard()는
// document.querySelectorAll('.module-card') 전체(=React가 그린 kfd 카드 포함)를 돌며
// card.dataset.module을 읽어 네이티브 addEventListener를 건다 — 이건 같은 파일의
// applyStudentModuleVisibility()가 교사가 숨긴 모듈을 감추려고 동일한 data-module
// 속성을 읽는 것과 같은 배선이라, kfd 카드에서 data-module을 제거하면 "학급별 모듈
// 숨기기" 기능이 kfd에서만 깨진다(확인 완료: #student-dashboard가 바로 이 React 셸의
// 마운트 컨테이너라 그 스코프 셀렉터가 실제로 kfd 카드에 매치된다). 그래서 data-module은
// 그대로 두고, 그 네이티브 리스너가 부르는 전역 openModule()의 switch(module)에 'kfd'
// case가 없어 default로 빠지며 "알 수 없는 모듈" 콘솔 에러를 남기는 지점만 여기서
// 무해화한다. app-classic.js(역시 -classic 래칫, 수정 금지)의 switch 자체는 건드리지
// 않고, 그 함수를 부르는 진입점만 kfd에 한해 조용히 no-op으로 감싼다. kfd는 완전히
// React 소유라 이 전역 호출이 실질적으로 할 일이 없다 — 실제 화면 전환은 아래
// ModuleCard의 handleClick이 setKfdScreenState로 전담한다. 다른 모듈은 원래
// openModule을 그대로 통과시켜 동작을 전혀 바꾸지 않는다.
function installKfdOpenModuleGuard() {
  if (typeof window === 'undefined') return;
  const current = window.openModule;
  if (typeof current !== 'function' || current.__isKfdGuarded) return;
  const original = current;
  function guardedOpenModule(moduleId, ...rest) {
    if (moduleId === 'kfd') return undefined;
    return original.call(this, moduleId, ...rest);
  }
  guardedOpenModule.__isKfdGuarded = true;
  window.openModule = guardedOpenModule;
}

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
      // KFD는 완전히 React 소유 모듈이다. student-dashboard-classic.js가 이 카드에도
      // (다른 모듈과 동일하게) 네이티브 클릭 리스너를 걸지만, installKfdOpenModuleGuard()가
      // 그 리스너가 부르는 전역 openModule('kfd') 호출을 무해한 no-op으로 만들어 두었으므로
      // (파일 상단 참고) 그 경로는 아무 화면 전환도 하지 않는다 — 실제 화면 전환은 아래
      // 코드가 유일한 담당자다. app-classic.js는 건드리지 않고, openModule()의 화면 전환
      // 부분(모든 모듈에 공통, app-classic.js 2947-2989행)과 동일한 전역 함수/DOM 규약만
      // 재사용해 재현한다.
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

      // classic openModule()은 kfd에 대해 installKfdOpenModuleGuard()가 no-op으로 만들어
      // 두어 isModuleOpening 플래그를 건드리지 않으므로, 위에서 켠 플래그는 여기서 직접
      // 해제해야 한다(다른 모듈에서 이 플래그가 각 case의 초기화 완료 후 해제되는 것과
      // 동일한 역할).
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

  useEffect(() => {
    installKfdOpenModuleGuard();
  }, []);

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
