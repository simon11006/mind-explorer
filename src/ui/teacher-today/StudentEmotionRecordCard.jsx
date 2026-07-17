import React from 'react';
import { getEmotionIcon } from '../../app/legacy-utils-classic.js';

// 학생 1명의 감정기록 카드 — "오늘의 감정 분포"(가족별) 클릭 모달과 "오늘의 감정 기록"
// 전체보기 그리드 양쪽에서 재사용한다. 클래식 emotion-modal의 .student-emotion-card
// 마크업/클래스명을 그대로 따라 기존 CSS(css/04-dashboards-t-main.css)를 재사용한다.
export function StudentEmotionRecordCard({ record }) {
  const { studentNumber, studentName, emotion, intensity, reason } = record;
  const intensityValue = Number(intensity) || 0;

  return (
    <div className="student-emotion-card">
      <div className="student-basic-info">
        <span className="student-number">{studentNumber}번</span>
        <span className="student-name">{studentName}</span>
        <span className="student-emotion-badge">{getEmotionIcon(emotion)} {emotion}</span>
      </div>
      <div className="emotion-intensity">
        <span className="intensity-label">강도:</span>
        <span className="intensity-value">{intensityValue}</span>
        <div className="intensity-bar">
          <div className="intensity-fill" style={{ width: `${(intensityValue / 5) * 100}%` }} />
        </div>
      </div>
      {reason ? <div className="student-reason">"{reason}"</div> : null}
    </div>
  );
}
