import React, { useState } from 'react';
import { useAppState } from '../../app/AppStateContext.jsx';

// 관리자 전용 학교/학년/학급 스코프 선택 — 예전엔 "통합 관리 시스템" 타이틀 바가 헤더
// 아래 별도 줄을 차지했다("여기가 뭐 하는 곳인지 애매하다" 피드백). 같은 select/버튼(id는
// main-classic.js의 setupAdminFilterEvents가 getElementById로 그대로 찾으므로 유지)을
// 최상단 헤더 안으로 옮겨 헤더 하나로 통합한다.
function AdminScopeControls() {
  return (
    <div className="admin-scope-controls">
      <select id="admin-school-filter" defaultValue="" aria-label="학교 선택">
        <option value="">학교 선택</option>
      </select>
      <select id="admin-grade-filter" defaultValue="" aria-label="학년 선택">
        <option value="">학년 선택</option>
      </select>
      <select id="admin-class-filter" defaultValue="" aria-label="학급 선택">
        <option value="">학급 선택</option>
      </select>
      <button className="admin-scope-apply-btn" id="apply-admin-filters" type="button">
        적용
      </button>
    </div>
  );
}

function useTeacherLabel(currentUser, isAdminMode) {
  if (!currentUser) return '';
  if (isAdminMode) {
    return `${currentUser.name || '관리자'} 선생님 (시스템 관리자)`;
  }
  const { school, grade, class: cls, name } = currentUser;
  if (school && grade && cls && name) {
    return `${school} ${grade}학년 ${cls}반 ${name} 선생님`;
  }
  if (name) return `${name} 선생님`;
  return '';
}

export function TeacherShell({
  tabs = [],
  isAdminMode = false,
  currentTab = 'today',
  onHome,
  onTabClick,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState(currentTab || 'today');
  const { currentUser } = useAppState();
  const teacherLabel = useTeacherLabel(currentUser, isAdminMode);

  function selectTab(tabId) {
    setActiveTab(tabId);
    onTabClick?.(tabId);
  }

  function goHome() {
    setActiveTab('today');
    if (onHome) onHome();
    else onTabClick?.('today');
  }

  return (
    <>
      <header className="teacher-header" data-react-shell="true">
        <div className="teacher-brand-section">
          <button className="brand-home-btn" type="button" onClick={goHome}>
            <i className="bx bx-compass brand-icon" />
            <div className="dashboard-title-stack">
              <h1 className="dashboard-title"><span className="brand-text">마음탐험대</span></h1>
              <span className="dashboard-mode-label">
                {isAdminMode ? '관리자 대시보드' : '교사 대시보드'}
              </span>
            </div>
          </button>
        </div>

        {isAdminMode && <AdminScopeControls />}

        <div className="teacher-right-section">
          <div className="teacher-details">
            <span id="teacher-class">{teacherLabel}</span>
          </div>
          <button
            className="btn btn-secondary"
            id="teacher-logout-btn"
            data-react-handler="true"
            type="button"
            onClick={onLogout}
          >
            <i className="bx bx-log-out" /> 로그아웃
          </button>
        </div>
      </header>

      <nav className={`teacher-tabs ${isAdminMode ? 'admin-tabs' : ''}`} data-react-shell="true">
        <div className="teacher-tabs-container">
          {tabs.map((tab) => (
            <button
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              data-tab={tab.id}
              type="button"
              key={tab.id}
              onClick={() => selectTab(tab.id)}
            >
              <i className={tab.icon} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* 탭 콘텐츠는 레거시 loadTab()이 innerHTML로 채운다. React가 자식을
          관리하면 legacy의 innerHTML 교체와 충돌(removeChild NotFoundError)하므로
          이 컨테이너는 비워서 렌더하고 내용 소유권을 legacy에 둔다. */}
      <main className="teacher-content" id="tab-content" />
    </>
  );
}
