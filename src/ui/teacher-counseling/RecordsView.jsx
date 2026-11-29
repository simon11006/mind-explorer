import React from 'react';
import './records-view.css';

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

function RecordCard({ record, onView, onScheduleFollowUp, onDelete }) {
  return (
    <div className={`record-card-horizontal ${record.statusClass}`} data-record-id={record.id}>
      <div className="record-left-section">
        <div className="student-info-horizontal">
          <div className="student-avatar-medium" style={{ ...AVATAR_STYLE_BASE, backgroundColor: record.avatarBg }}>
            {record.avatarIcon}
          </div>
          <div className="student-details-horizontal">
            <h4 className="student-name-horizontal">
              {record.studentNumber}번 {record.displayName}
              {record.counseleeLabel ? <span className="counselee-badge">👪 {record.counseleeLabel}</span> : null}
            </h4>
            <span className="record-date-horizontal">{record.dateLabel} {record.time || '시간미기록'}</span>
          </div>
        </div>
      </div>

      <div className="record-middle-section">
        <div className="topic-result-row">
          <div className="topic-badge-horizontal">
            <span className="topic-icon">{record.topicIcon}</span>
            <span className="topic-text">{record.topic}</span>
          </div>
          {record.result ? (
            <div className="result-badge-horizontal">
              {record.resultIcon} {record.resultText}
            </div>
          ) : null}
        </div>

        <div className="summary-content-horizontal">
          <p className="summary-text-horizontal">{record.summary || '상담 내용이 기록되지 않았습니다.'}</p>
          {record.relatedText ? (
            <p className="record-extra-line"><span className="record-extra-label">👥 관련 학생</span>{record.relatedText}</p>
          ) : null}
          {record.teacherOpinion ? (
            <p className="record-extra-line record-guidance">
              <span className="record-extra-label">🧑‍🏫 지도 내용</span>{record.teacherOpinion}
            </p>
          ) : null}
        </div>
      </div>

      <div className="record-right-section">
        <div className="record-actions-horizontal">
          <button className="btn-action primary" type="button" title="상세보기" onClick={() => onView?.(record.id)}>
            📄 상세보기
          </button>
          {record.followUpNeeded ? (
            <button className="btn-action secondary" type="button" title="추가 상담" onClick={() => onScheduleFollowUp?.(record.id)}>
              📅 추가상담
            </button>
          ) : null}
          <button className="btn-action danger" type="button" title="기록 삭제" onClick={() => onDelete?.(record.id)}>
            🗑️
          </button>
        </div>
        {record.followUpNeeded ? (
          <div className="followup-indicator">
            <span className="followup-text">추가 상담 필요</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

const FILTER_OPTIONS = [
  { value: 'all', label: '전체 보기' },
  { value: 'follow-up', label: '추가 상담 필요' },
  { value: 'resolved', label: '문제 해결됨' },
  { value: 'improved', label: '개선됨' },
  { value: 'ongoing', label: '지속 관찰' },
];

function RecordsGrid({ records, onView, onScheduleFollowUp, onDelete }) {
  return (
    <div className="records-grid">
      {records.map((record) => (
        <RecordCard key={record.id} record={record} onView={onView} onScheduleFollowUp={onScheduleFollowUp} onDelete={onDelete} />
      ))}
    </div>
  );
}

const DEFAULT_EMPTY = { title: '해당 조건의 상담 기록이 없어요', text: '다른 필터를 선택해보세요' };

export function RecordsView({
  records = [],
  groups = null,
  relatedRecords = [],
  picker = null,
  empty = DEFAULT_EMPTY,
  totalCount,
  monthName = '',
  periodMode = 'month',
  periodRange = '',
  filterType = 'all',
  onPrevMonth = () => {},
  onNextMonth = () => {},
  onPeriodModeChange,
  onFilterChange = () => {},
  onDownload,
  onAddPastRecord,
  onView = (id) => window.viewRecordDetailModal?.(id),
  onScheduleFollowUp = (id) => window.scheduleFollowUp?.(id),
  onDelete = (id) => window.deleteRecord?.(id),
}) {
  const count = totalCount ?? records.length;
  const byStudent = periodMode === 'student';
  const header = (
    <div className="records-header-with-nav">
      <div className="records-title-with-nav">
        <div className="records-nav-section">
          {byStudent ? null : (
            <button className="nav-btn" type="button" aria-label={periodMode === 'schoolYear' ? '이전 학년도' : '이전 달'} onClick={onPrevMonth}>◀</button>
          )}
          <div className="records-title-section">
            <h3>📝 {monthName} 상담 기록{count > 0 ? ` (${count}건)` : ''}</h3>
            {periodRange ? <span className="records-period-range">{periodRange}</span> : null}
          </div>
          {byStudent ? null : (
            <button className="nav-btn" type="button" aria-label={periodMode === 'schoolYear' ? '다음 학년도' : '다음 달'} onClick={onNextMonth}>▶</button>
          )}
        </div>
        <div className="records-toolbar">
          {onPeriodModeChange ? (
            <div className="records-period-toggle" role="group" aria-label="보기 단위">
              <button
                type="button"
                className={periodMode === 'month' ? 'is-active' : ''}
                aria-pressed={periodMode === 'month'}
                onClick={() => onPeriodModeChange('month')}
              >
                월별
              </button>
              <button
                type="button"
                className={periodMode === 'schoolYear' ? 'is-active' : ''}
                aria-pressed={periodMode === 'schoolYear'}
                onClick={() => onPeriodModeChange('schoolYear')}
              >
                학년도 전체
              </button>
              <button
                type="button"
                className={periodMode === 'student' ? 'is-active' : ''}
                aria-pressed={periodMode === 'student'}
                onClick={() => onPeriodModeChange('student')}
              >
                학생별
              </button>
            </div>
          ) : null}
          {picker}
          {onFilterChange ? (
            <div className="records-filter">
              <select value={filterType} onChange={(event) => onFilterChange(event.target.value)}>
                {FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          ) : null}
          {onDownload ? (
            <button type="button" className="records-tool-btn" onClick={onDownload}>⬇️ 내려받기</button>
          ) : null}
          {onAddPastRecord ? (
            <button type="button" className="records-tool-btn primary" onClick={onAddPastRecord}>✍️ 지난 상담 바로 기록</button>
          ) : null}
        </div>
      </div>
    </div>
  );

  const relatedSection = relatedRecords.length > 0 ? (
    <section className="records-related-section">
      <h4 className="records-month-heading">👥 관련 학생으로 적힌 상담 <span>({relatedRecords.length}건)</span></h4>
      <p className="records-related-hint">다른 학생의 상담에 관련 학생으로 적힌 기록이에요. 내려받기에는 포함되지 않아요.</p>
      <RecordsGrid records={relatedRecords} onView={onView} onScheduleFollowUp={onScheduleFollowUp} onDelete={onDelete} />
    </section>
  ) : null;

  if (count === 0) {
    return (
      <div className="records-container">
        {header}
        {empty ? (
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <h3>{empty.title}</h3>
            <p>{empty.text}</p>
          </div>
        ) : null}
        {relatedSection}
      </div>
    );
  }

  return (
    <div className="records-container">
      {header}
      {groups ? (
        groups.map((g) => (
          <section className="records-month-group" key={g.key}>
            <h4 className="records-month-heading">{g.label} <span>({g.records.length}건)</span></h4>
            <RecordsGrid records={g.records} onView={onView} onScheduleFollowUp={onScheduleFollowUp} onDelete={onDelete} />
          </section>
        ))
      ) : (
        <RecordsGrid records={records} onView={onView} onScheduleFollowUp={onScheduleFollowUp} onDelete={onDelete} />
      )}
      {relatedSection}
    </div>
  );
}
