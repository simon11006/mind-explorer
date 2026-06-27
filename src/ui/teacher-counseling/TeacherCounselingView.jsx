import React from 'react';
import { useTeacherCounselingData } from './useTeacherCounselingData.js';

function Stat({ value, label }) {
  const textStyle = {
    color: '#FFFFFF',
    textShadow: '0 2px 4px rgba(0, 0, 0, 0.5)',
    fontWeight: 700,
  };
  const labelStyle = {
    color: '#FFFFFF',
    textShadow: '0 1px 3px rgba(0, 0, 0, 0.4)',
    fontWeight: 600,
  };

  return (
    <div className="stat-item">
      <div className="stat-number" style={textStyle}>{value}</div>
      <div className="stat-label" style={labelStyle}>{label}</div>
    </div>
  );
}

function TabButton({ view, icon, label, active = false, badge, onSwitchView }) {
  return (
    <button
      className={`tab-btn${active ? ' active' : ''}`}
      data-view={view}
      type="button"
      onClick={() => onSwitchView?.(view)}
    >
      <i className="icon">{icon}</i>
      <span>{label}</span>
      {badge ? <span className="badge">{badge}</span> : null}
    </button>
  );
}

export function TeacherCounselingViewManaged({ teacherInfo, onSwitchView }) {
  const { loading, newRequestsCount, todayScheduleCount, monthlyCount } = useTeacherCounselingData(teacherInfo);
  const val = (n) => loading ? '-' : n;
  return (
    <TeacherCounselingView
      newRequestsCount={val(newRequestsCount)}
      todayScheduleCount={val(todayScheduleCount)}
      monthlyCount={val(monthlyCount)}
      onSwitchView={onSwitchView}
    />
  );
}

export function TeacherCounselingView({
  newRequestsCount = 0,
  todayScheduleCount = 0,
  monthlyCount = 0,
  onSwitchView = (view) => window.switchCounselingView?.(view),
}) {
  return (
    <div className="counseling-main-container" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <div className="counseling-header teacher-header-unified app-shell__teacher-header">
        <div className="header-content">
          <div className="header-text">
            <h2><i className="bx bx-conversation" /> 상담 관리</h2>
            <p>학생들의 마음 상담을 관리해보세요</p>
          </div>
        </div>
        <div className="header-stats">
          <Stat value={newRequestsCount} label="새 요청" />
          <Stat value={todayScheduleCount} label="오늘 일정" />
          <Stat value={monthlyCount} label="이번 달" />
        </div>
      </div>

      <div className="counseling-tabs">
        <TabButton view="requests" icon="📬" label="상담 요청함" active badge={newRequestsCount || null} onSwitchView={onSwitchView} />
        <TabButton view="schedule" icon="📅" label="월간 일정" onSwitchView={onSwitchView} />
        <TabButton view="records" icon="📝" label="상담 기록" onSwitchView={onSwitchView} />
      </div>

      <div className="counseling-content" id="counseling-content" />
    </div>
  );
}
