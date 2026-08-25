/*
 * 학생 홈에서 모듈 화면을 여는 단일 진입점.
 * (기존 StudentDashboardShell.jsx의 ModuleCard/installKfdOpenModuleGuard 로직 이동)
 *
 * app-classic.js의 setAppScreenState(비export)+notifyAppStateChange(비export)의 실제 동작을
 * 로컬로 복제한다. app-classic.js는 클래식 래칫으로 수정 금지(export 추가도 불가).
 * student-dashboard-classic.js(수정 금지)의 updateStudentDashboard()는 .module-card 전체에
 * 네이티브 클릭 리스너를 걸어 전역 openModule()을 부른다 — openModule()의 switch에는 'kfd'
 * case가 없어 default 에러를 내므로, 그 진입점만 kfd에 한해 no-op으로 감싼다(가드).
 * kfd의 실제 화면 전환은 openStudentModule('kfd')가 전담한다(완전 React 소유 모듈).
 *
 * 2026-08-26: 같은 규약을 쓰는 모듈이 하나 더 생겨(감정 복습하기) 목록으로 일반화했다.
 * 여기 등록된 모듈은 openModule() switch를 타지 않으므로 app-classic.js를 건드릴 필요가 없다.
 */

// { 모듈 id: { screenId, mount } } — mount는 화면을 띄운 뒤 부를 전역 마운트 함수 이름.
const REACT_OWNED_MODULES = {
  kfd: { screenId: 'kfd-module', mount: null },
  'emotion-review': { screenId: 'emotion-review-module', mount: 'mountEmotionReview' },
};
import { AppState } from '../../app/app-classic.js';

export function installKfdOpenModuleGuard() {
  if (typeof window === 'undefined') return;
  const current = window.openModule;
  if (typeof current !== 'function' || current.__isKfdGuarded) return;
  const original = current;
  function guardedOpenModule(moduleId, ...rest) {
    // React 소유 모듈은 classic switch에 case가 없어 default 에러를 낸다 — 여기서 가로챈다.
    if (REACT_OWNED_MODULES[moduleId]) {
      openStudentModule(moduleId);
      return undefined;
    }
    return original.call(this, moduleId, ...rest);
  }
  guardedOpenModule.__isKfdGuarded = true;
  window.openModule = guardedOpenModule;
}

function setReactModuleScreenState(screenId, options = {}) {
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

export function openStudentModule(moduleId) {
  if (typeof window === 'undefined' || !moduleId) return;

  const owned = REACT_OWNED_MODULES[moduleId];
  if (owned) {
    // openModule()의 화면 전환 부분(app-classic.js 2947-2989행)과 동일한 전역/DOM 규약 재현.
    if (window.isModuleOpening) return;
    window.isModuleOpening = true;
    window.isTeacherViewMode = false;
    setReactModuleScreenState(owned.screenId, { currentModule: moduleId });
    window.scrollTo({ top: 0, behavior: 'auto' });

    document.querySelectorAll('.screen, .module-screen').forEach((el) => {
      el.classList.add('hidden');
      el.style.display = 'none';
    });

    const target = document.getElementById(owned.screenId);
    if (target) {
      target.classList.remove('hidden');
      target.style.display = 'block';
      window.requestAnimationFrame?.(() => {
        window.scrollTo({ top: 0, behavior: 'auto' });
      });
    }
    if (owned.mount && typeof window[owned.mount] === 'function') {
      try {
        window[owned.mount](owned.screenId, { onBack: () => window.showScreen?.('student-dashboard') });
      } catch (error) {
        console.error(`${moduleId} 마운트 실패:`, error);
      }
    }

    // classic openModule()은 이 모듈들에 대해 가드가 no-op이라 isModuleOpening을 해제하지 않으므로
    // 여기서 직접 해제한다.
    window.isModuleOpening = false;
    return;
  }

  if (typeof window.openModule === 'function') {
    window.openModule(moduleId);
  }
}
