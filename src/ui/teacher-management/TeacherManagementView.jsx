import React from 'react';

export function TeacherManagementView({ accessDenied = false }) {
  if (accessDenied) {
    return (
      <div className="access-denied">
        <i className="bx bx-lock" />
        <h3>접근 권한이 없습니다</h3>
        <p>교사 관리 기능은 관리자만 사용할 수 있습니다.</p>
      </div>
    );
  }

  return (
    <div id="t-management">
      <div className="loading-container">
        <div className="loading-spinner" />
        <p>교사 관리 시스템을 초기화하는 중...</p>
      </div>
    </div>
  );
}
