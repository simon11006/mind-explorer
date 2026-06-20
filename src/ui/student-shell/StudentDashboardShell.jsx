import React, { useEffect, useState } from 'react';
import { useWindowAppState } from '../../app/AppStateContext.jsx';

function ModuleCard({ collection }) {
  const { icon, i18nKey, title, description, screenId } = collection.ui;

  function handleClick() {
    if (typeof window !== 'undefined' && typeof window.openModule === 'function') {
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

function useModuleCollections(windowRef) {
  const [collections, setCollections] = useState(
    () => windowRef?.MaumData?.testCollections ?? null
  );

  useEffect(() => {
    if (collections !== null) return;
    const id = window.setInterval(() => {
      const cols = windowRef?.MaumData?.testCollections;
      if (cols) {
        setCollections(cols);
        window.clearInterval(id);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [collections, windowRef]);

  return collections;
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

export function StudentDashboardShell({ windowRef = typeof window !== 'undefined' ? window : null }) {
  const { currentUser } = useWindowAppState(windowRef);
  const dateStr = useKoreanDate();
  const collections = useModuleCollections(windowRef);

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
        <div className="modules-grid" data-react-rendered={collections ? 'true' : undefined}>
          {collections
            ? collections.map((c) => <ModuleCard key={c.id} collection={c} />)
            : null}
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
