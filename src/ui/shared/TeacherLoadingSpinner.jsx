import React from 'react';

export function TeacherLoadingSpinner({ text = '데이터를 불러오는 중', subtext = '잠시만 기다려주세요' }) {
  return (
    <div className="teacher-loading">
      <div className="teacher-loading-spinner" />
      <div className="teacher-loading-text">
        {text}
        <div className="teacher-loading-dots">
          <div className="dot" />
          <div className="dot" />
          <div className="dot" />
        </div>
      </div>
      <div className="teacher-loading-subtext">{subtext}</div>
    </div>
  );
}
