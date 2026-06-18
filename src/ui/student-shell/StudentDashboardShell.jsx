import React from 'react';

export function StudentDashboardShell() {
  return (
    <>
      <header className="app-shell__student-header">
        <h1 id="dashboard-greeting">안녕하세요, <span id="student-name">학생</span>!</h1>
        <p id="student-info">3학년 1반 1번</p>
        <p id="current-date">2025년 5월 9일 금요일</p>
      </header>
      <div className="main-content">
        <div className="modules-grid" />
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
