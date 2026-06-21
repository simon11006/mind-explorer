import React from 'react';

const AVATAR_STYLE_BASE = {
  color: 'white',
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 40,
  height: 40,
  fontSize: '1.2rem',
  textAlign: 'center',
  lineHeight: 1,
  verticalAlign: 'middle',
  position: 'relative',
  fontFamily: "'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif",
  transform: 'translateY(-1px)',
};

function RequestCard({ request, onDelete, onSchedule }) {
  return (
    <div className={`counseling-request-card-new ${request.urgencyClass}`} data-request-id={request.id}>
      <div className="card-header-new">
        <div className="student-info-new">
          <div className="student-avatar-new" style={{ ...AVATAR_STYLE_BASE, backgroundColor: request.avatarBg }}>
            {request.avatarIcon}
          </div>
          <span className="student-name-new">{request.studentNumber}번 {request.displayName}</span>
          <span className={`urgency-badge-new ${request.urgencyClass}`}>{request.urgencyText}</span>
        </div>
        <div className="card-actions-new">
          <span className="time-display-new">{request.timeAgo}</span>
          <button className="delete-btn-new" type="button" title="삭제" onClick={() => onDelete?.(request.id)}>✖️</button>
        </div>
      </div>

      <div className="card-content-new">
        <div className="info-row-new">
          <span className="info-label-new">상담주제:</span>
          <span className="info-value-new">{request.topic || '일반 상담'}</span>
          {request.emotion ? (
            <span className="emotion-compact">
              {request.emotionIcon} {request.emotion}
              {request.intensity ? <span className="intensity-compact">({request.intensity}/5)</span> : null}
            </span>
          ) : null}
        </div>

        {request.reason ? <div className="request-content-new">"{request.reason}"</div> : null}

        <div className="date-info-new">{request.actualDate}</div>
      </div>

      <button className="schedule-btn-new" type="button" onClick={() => onSchedule?.(request.id)}>
        📅 일정잡기
      </button>
    </div>
  );
}

export function RequestsView({
  requests = [],
  onRefresh = () => window.refreshRequests?.(),
  onShowScheduleForm = () => window.handleShowScheduleForm?.(),
  onDelete = (id) => window.deleteRequest?.(id),
  onSchedule = (id) => window.scheduleRequest?.(id),
}) {
  if (!requests.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📭</div>
        <h3>새로운 상담 요청이 없어요</h3>
        <p>학생들이 상담을 요청하면 여기에 표시됩니다</p>
      </div>
    );
  }

  return (
    <div className="requests-container">
      <div className="requests-header">
        <h3>📬 새로운 상담 요청 ({requests.length}건)</h3>
        <div className="requests-actions">
          <button className="btn btn-outline" type="button" onClick={onRefresh}>
            <i className="icon">🔄</i> 새로고침
          </button>
          <button className="btn btn-success" type="button" onClick={onShowScheduleForm}>
            ➕ 새 상담 예약
          </button>
        </div>
      </div>

      <div className="requests-grid">
        {requests.map((request) => (
          <RequestCard key={request.id} request={request} onDelete={onDelete} onSchedule={onSchedule} />
        ))}
      </div>
    </div>
  );
}
