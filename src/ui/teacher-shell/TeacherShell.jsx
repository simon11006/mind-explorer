import React, { useState } from 'react';

function AdminControlPanel() {
  return (
    <div className="admin-filters">
      <div className="admin-filters-container">
        <div className="admin-title">
          <h2>통합 관리 시스템</h2>
          <span className="admin-badge">관리자</span>
        </div>

        <div className="control-selectors">
          <div className="selector-group">
            <select id="admin-school-filter" defaultValue="">
              <option value="">학교 선택</option>
            </select>
          </div>

          <div className="selector-group">
            <select id="admin-grade-filter" defaultValue="">
              <option value="">학년 선택</option>
            </select>
          </div>

          <div className="selector-group">
            <select id="admin-class-filter" defaultValue="">
              <option value="">학급 선택</option>
            </select>
          </div>

          <button className="btn btn-primary" id="apply-admin-filters" type="button">
            적용
          </button>
        </div>
      </div>
    </div>
  );
}

function LoadingPlaceholder() {
  return (
    <div className="loading-container">
      <div className="loading-spinner" />
      <p>로딩 중...</p>
    </div>
  );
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
        <div className="teacher-right-section">
          <div className="teacher-details">
            <span id="teacher-name" />
            <span id="teacher-school" />
            <span id="teacher-class" />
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

      {isAdminMode && <AdminControlPanel />}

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

      <main className="teacher-content" id="tab-content">
        <LoadingPlaceholder />
      </main>
    </>
  );
}
