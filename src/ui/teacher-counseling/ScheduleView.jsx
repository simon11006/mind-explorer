import React from 'react';
import './records-view.css';

/*
 * 캘린더 그리드 자체(renderMonthlyCalendar)는 날짜 클릭마다 alert/confirm만 띄우는
 * 자기완결형 문자열 렌더라 우선 dangerouslySetInnerHTML로 그대로 옮긴다(TeacherTestsView의
 * tableRowsHtml과 동일 패턴). 헤더/범례/새 상담 예약 버튼만 진짜 React로 소유한다.
 */
export function ScheduleView({
  monthLabel = '',
  calendarHtml = '',
  onPrevMonth = () => window.changeMonth?.(-1),
  onNextMonth = () => window.changeMonth?.(1),
  onShowScheduleForm = () => window.handleShowScheduleForm?.(),
  onAddPastRecord,
}) {
  return (
    <div className="schedule-container">
      <div className="schedule-header">
        <h3>📅 월간 상담 일정</h3>
        <div className="calendar-navigation">
          <button className="btn btn-sm" type="button" onClick={onPrevMonth}>◀ 이전 달</button>
          <span className="current-month">{monthLabel}</span>
          <button className="btn btn-sm" type="button" onClick={onNextMonth}>다음 달 ▶</button>
        </div>
      </div>

      <div className="schedule-legend-top">
        <div className="schedule-legend">
          <div className="legend-item">
            <span className="legend-color scheduled" />
            <span>예정된 상담</span>
          </div>
          <div className="legend-item">
            <span className="legend-color completed" />
            <span>완료된 상담</span>
          </div>
          <div className="legend-item">
            <span className="legend-color pending" />
            <span>미완료 상담</span>
          </div>
          <div className="legend-item">
            <span className="legend-color today" />
            <span>오늘</span>
          </div>
        </div>
        <div className="quick-actions-top">
          <button className="btn btn-primary" type="button" onClick={onShowScheduleForm}>
            ➕ 새 상담 예약
          </button>
          {onAddPastRecord ? (
            <button className="btn btn-outline" type="button" onClick={onAddPastRecord}>
              ✍️ 지난 상담 바로 기록
            </button>
          ) : null}
        </div>
      </div>

      <div className="schedule-content">
        <div className="calendar-container" dangerouslySetInnerHTML={{ __html: calendarHtml }} />
      </div>
    </div>
  );
}
