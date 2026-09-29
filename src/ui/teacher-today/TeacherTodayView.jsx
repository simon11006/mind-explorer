import React, { useState, useEffect } from 'react';
import { useTeacherTodayData } from './useTeacherTodayData.js';
import { getEmotionCategory, getEmotionIcon, getStudentEmoji as getStudentEmojiDefault, parseStudentId } from '../../app/legacy-utils-classic.js';
import { checkSessionEmergency } from '../../data/ai-chat-safety.js';
import { downloadTodayWeatherScreenshot } from './screenshot.js';
import { TodayEmotionDistribution } from './TodayEmotionDistribution.jsx';
import { StudentEmotionRecordCard } from './StudentEmotionRecordCard.jsx';
import './family-emotion.css';
import { todayKeyKST, shiftDateKey, formatDateKoreanWithDay, dayWordFor } from './date-keys.js';

function parseStudentIdSafe(studentId) {
  return parseStudentId(studentId);
}

function checkSessionEmergencySafe(session) {
  return checkSessionEmergency(session);
}

function getEmotionCategorySafe(emotion) {
  return getEmotionCategory(emotion);
}

function getEmotionIconSafe(emotion) {
  return getEmotionIcon(emotion);
}

function AIChatStudentCard({ session }) {
  const studentInfo = parseStudentIdSafe(session.studentId);
  const startTime = new Date(session.startTime);
  const dateString = startTime.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', weekday: 'short' });
  const isEmergency = checkSessionEmergencySafe(session);
  const emotion = session.emotionContext?.emotion;
  const onView = () => window.viewAIChatSession?.(session.id);

  return (
    <div className={`mindcare-ai-card${isEmergency ? ' emergency' : ''}`} onClick={onView}>
      <div className="mindcare-top-section">
        <div className="mindcare-avatar">🤖</div>
        <div className="mindcare-student-area">
          <div className="mindcare-student-name">{studentInfo.number}번 {session.studentName}</div>
        </div>
        <div className="mindcare-timestamp">{dateString}</div>
        {isEmergency ? <div className="mindcare-emergency">🚨</div> : null}
      </div>
      <div className="mindcare-action-section">
        {emotion ? (
          <div className={`mindcare-emotion-badge ${getEmotionCategorySafe(emotion)}`}>
            {getEmotionIconSafe(emotion)} {emotion}
          </div>
        ) : null}
        <button
          className="mindcare-detail-btn"
          type="button"
          onClick={(e) => { e.stopPropagation(); window.viewAIChatSession?.(session.id); }}
        >
          상세보기
        </button>
      </div>
    </div>
  );
}

function ScheduledCounselingCard({ session }) {
  const time = session.time || '시간 미정';
  const studentName = session.studentName || '학생명 없음';
  const studentNumber = session.studentNumber || '';
  const topic = session.topic || '상담 주제 없음';
  const location = session.location || '상담실';
  const onView = () => window.viewScheduledCounseling?.(session.id);

  return (
    <div className="counseling-request-card-compact scheduled-card" onClick={onView}>
      <div className="compact-student-info">
        <div className="compact-avatar"><i className="bx bx-user" /></div>
        <div className="compact-details">
          <div className="compact-name">{studentName} {studentNumber ? `(${studentNumber}번)` : ''}</div>
        </div>
      </div>
      <div className="scheduled-plain-text">
        <span className="plain-text">{time}</span>
        <span className="plain-text">{location}</span>
        <span className="plain-text">{topic}</span>
      </div>
      <div className="compact-actions">
        <button
          className="btn-compact btn-start"
          type="button"
          onClick={(e) => { e.stopPropagation(); window.startCounseling?.(session.id); }}
        >
          <i className="bx bx-play" /> 상담 시작
        </button>
        <button
          className="btn-compact btn-reschedule"
          type="button"
          onClick={(e) => { e.stopPropagation(); window.rescheduleCounseling?.(session.id); }}
        >
          <i className="bx bx-calendar-edit" /> 일정 변경
        </button>
      </div>
    </div>
  );
}

const EMOTION_ICONS = {
  emotion: '😟',
  counseling: '💬',
  ai_emergency: '🤖🚨',
};

function AlertCard({ alert, onAlertAction }) {
  const levelClass = { high: 'alert-high', medium: 'alert-medium', low: 'alert-low' }[alert.level] || '';
  const icon = EMOTION_ICONS[alert.type] || '📝';
  const actionLabel = { counseling: '상담 예약', schedule: '요청 확인', reply: '답변하기' }[alert.action];

  return (
    <div className={`alert-card ${levelClass}`}>
      <div className="alert-left">
        <div className="alert-icon">{icon}</div>
        <div className="student-info">
          <div className="student-name">{alert.studentNumber}번 {alert.studentName || ''}</div>
          <div className="student-message">{alert.message}</div>
        </div>
      </div>
      <div className="alert-center">
        {alert.reason ? (
          <div className="student-story-text">"{alert.reason}"</div>
        ) : (
          <div className="no-reason"><span>작성된 내용이 없습니다</span></div>
        )}
      </div>
      <div className="alert-right">
        {actionLabel && (
          <button className="btn btn-primary btn-sm" type="button" onClick={() => onAlertAction?.(alert.action, alert.studentNumber)}>
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

function CounselingRequestCard({ request, getStudentEmoji, onScheduleFromToday }) {
  const urgencyClass = { urgent: 'urgent', high: 'high', normal: 'normal' }[request.urgency] || 'normal';
  const emoji = getStudentEmoji ? getStudentEmoji(request.studentNumber) : '👤';

  return (
    <div className={`counseling-request-card-compact ${urgencyClass}`}>
      <div className="compact-student-info">
        <div className="compact-avatar">{emoji}</div>
        <div className="compact-details">
          <div className="compact-name">{request.studentNumber}번 {request.studentName}</div>
          <div className="compact-topic">{request.topic}</div>
        </div>
      </div>
      <div className="compact-actions">
        <button
          className="btn-compact btn-schedule"
          type="button"
          onClick={() => onScheduleFromToday?.(request.id)}
        >
          일정잡기
        </button>
      </div>
    </div>
  );
}

function StudentNotParticipated({ student }) {
  return (
    <div className="student-item-compact">
      <span className="student-number">{student.number}번</span>
      <span className="student-name">{student.name}</span>
    </div>
  );
}

const SCREENSHOT_BTN_DEFAULT_STYLE = {
  background: 'rgba(255, 255, 255, 0.2)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  color: 'white',
  padding: '10px 16px',
  borderRadius: 8,
  fontWeight: 600,
  fontSize: '0.9rem',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  transition: 'all 0.3s ease',
  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

const SCREENSHOT_BTN_HOVER_STYLE = {
  ...SCREENSHOT_BTN_DEFAULT_STYLE,
  background: 'rgba(255, 255, 255, 0.3)',
  borderColor: 'rgba(255, 255, 255, 0.5)',
  transform: 'translateY(-1px)',
  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
  color: 'white',
};

function Header({ todayLabel, onPrevDate, onNextDate, onDateClick, onDownloadScreenshot, isToday = true, onToday, isLoading = false }) {
  const [isHighlighted, setIsHighlighted] = useState(false);
  return (
    <div className="dashboard-header teacher-header-unified app-shell__teacher-header">
      <div className="header-content">
        <div className="title-section">
          <h2 className="dashboard-title">
            <i className="bx bx-sun" /> 오늘 마음 날씨
          </h2>
          <p className="header-subtitle">선택한 날짜의 우리 반 친구들의 마음을 확인해보세요</p>
        </div>
      </div>
      <div className="header-actions">
        <button
          id="screenshot-download-btn-unique"
          className="btn btn-primary"
          type="button"
          onClick={onDownloadScreenshot}
          onMouseEnter={() => setIsHighlighted(true)}
          onMouseLeave={() => setIsHighlighted(false)}
          onFocus={() => setIsHighlighted(true)}
          onBlur={() => setIsHighlighted(false)}
          title="오늘 마음 날씨 결과를 이미지로 다운로드"
          style={isHighlighted ? SCREENSHOT_BTN_HOVER_STYLE : SCREENSHOT_BTN_DEFAULT_STYLE}
        >
          <i className="bx bx-download" /> 결과 다운로드
        </button>
      </div>
      <div className="date-navigation">
        <button className="btn btn-icon date-nav-btn" type="button" onClick={onPrevDate} title="이전 날">
          <i className="bx bx-chevron-left" />
        </button>
        <span className="date-display" onClick={onDateClick} aria-live="polite">
          {todayLabel}
          {isLoading ? <i className="bx bx-loader-alt bx-spin today-date-loading" aria-label="불러오는 중" /> : null}
        </span>
        <button className="btn btn-icon date-nav-btn" type="button" onClick={onNextDate} title="다음 날">
          <i className="bx bx-chevron-right" />
        </button>
        {!isToday && onToday ? (
          <button className="today-jump-btn" type="button" onClick={onToday} title="오늘 날짜로 돌아가기">
            오늘
          </button>
        ) : null}
      </div>
    </div>
  );
}

function SummaryCard({ type, icon, title, value, unit = '명', subtext }) {
  return (
    <div className={`today-summary-card ${type}`}>
      <div className="today-card-icon">
        <i className={`bx ${icon}`} />
      </div>
      <div className="today-card-content">
        <h3>{title}</h3>
        <div className="today-value-unit-container">
          <div className="today-card-value">{value}</div>
          <div className="today-card-subtext">{unit}</div>
        </div>
        {subtext ? <div className="today-card-subtext">{subtext}</div> : null}
      </div>
    </div>
  );
}

function FilterRequired() {
  return (
    <div className="today-emotions-container" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <div className="analysis-header">
        <div className="header-content">
          <div className="title-section">
            <h2 className="page-title">
              <i className="bx bx-sun" /> 오늘 마음 날씨
            </h2>
            <p className="page-subtitle">오늘 우리 반 학생들의 마음상태를 확인해보세요</p>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
        <div style={{ textAlign: 'center', background: '#f8f9fa', padding: '40px 60px', borderRadius: 12, border: '2px solid #e9ecef' }}>
          <div style={{ color: '#495057', fontSize: '1.4rem', fontWeight: 600, marginBottom: 8 }}>
            학교, 학년, 반을 선택해주세요
          </div>
          <div style={{ color: '#6c757d', fontSize: '1rem' }}>
            상단 필터에서 조건을 선택하시면 학생 목록이 표시됩니다.
          </div>
        </div>
      </div>
    </div>
  );
}

export function TeacherTodayView({
  needsFilter = false,
  todayLabel = '',
  stats = {},
  alerts = [],
  counselingRequests = [],
  aiChatCount = 0,
  hasEmotions = false,
  todayEmotions = [],
  onPrevDate = () => window.navigateDate?.('prev'),
  onNextDate = () => window.navigateDate?.('next'),
  onDateClick = () => window.showDatePicker?.(),
  aiChatSessions = [],
  scheduledCounselings = [],
  onAlertAction = (action, studentNumber) => {
    if (action === 'counseling') window.scheduleCounseling?.(studentNumber);
    else if (action === 'schedule') window.viewCounselingRequest?.(studentNumber);
    else if (action === 'reply') window.goToWorryBoard?.();
  },
  getStudentEmoji = getStudentEmojiDefault,
  onScheduleFromToday = (id) => window.scheduleFromToday?.(id),
  onDownloadScreenshot = () => downloadTodayWeatherScreenshot(),
  onRequestAI = () => window.generateAIRecommendation?.(),
  onRefreshAI = () => window.refreshAIRecommendation?.(),
  dayWord = '오늘',
  isToday = true,
  onToday,
  isLoading = false,
}) {
  const [aiRequested, setAiRequested] = useState(false);

  useEffect(() => {
    setAiRequested(false);
  }, [todayLabel]);

  if (needsFilter) return <FilterRequired />;

  const notParticipated = stats.notParticipated || [];
  const totalStudents = stats.totalStudents || 0;

  const sortedScheduledCounselings = [...scheduledCounselings].sort((a, b) => {
    const timeA = a.time || '00:00';
    const timeB = b.time || '00:00';
    return timeA.localeCompare(timeB);
  });
  const sortedAiChatSessions = [...aiChatSessions].sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
  const sortedTodayEmotions = [...todayEmotions].sort((a, b) => Number(a.studentNumber) - Number(b.studentNumber));

  const requestAIRecommendation = () => {
    setAiRequested(true);
    window.setTimeout(onRequestAI, 0);
  };

  return (
    <div className={`today-dashboard${isLoading ? ' is-reloading' : ''}`} style={{ minHeight: 'calc(100vh - 250px)' }} aria-busy={isLoading}>
      <Header
        todayLabel={todayLabel}
        onPrevDate={onPrevDate}
        onNextDate={onNextDate}
        onDateClick={onDateClick}
        onDownloadScreenshot={onDownloadScreenshot}
        isToday={isToday}
        onToday={onToday}
        isLoading={isLoading}
      />

      <div className="today-summary-cards">
        <SummaryCard type="total" icon="bx-group" title="전체 학생" value={totalStudents} />
        <SummaryCard type="participated" icon="bx-check-circle" title="감정 기록" value={stats.participatedStudents || 0} subtext={`${stats.participationRate || 0}%`} />
        <SummaryCard type="attention" icon="bx-error-circle" title="관찰 필요" value={stats.attentionNeeded || 0} />
        <SummaryCard
          type="pending"
          icon="bx-time-five"
          title="대기 중"
          value={notParticipated.length}
          subtext={totalStudents === 0 ? '등록된 학생 없음' : '미참여 학생'}
        />
      </div>

      <div className="alerts-section">
        <h3 className="section-title">
          <i className="bx bx-bell" /> 긴급 알림
          <span className="alert-count">{alerts.length}</span>
        </h3>
        <div className="alerts-container">
          {alerts.length > 0 ? (
            alerts.map((alert, i) => <AlertCard key={alert.studentNumber ?? i} alert={alert} onAlertAction={onAlertAction} />)
          ) : (
            <div className="no-alerts">
              <p>😊 {dayWord}은 특별한 알림이 없습니다!</p>
              <p className="alert-note">부정 감정(슬퍼, 화가 나, 걱정돼, 외로워)을 강도 5로 기록한 학생이 있으면 알림이 표시됩니다.</p>
            </div>
          )}
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <TodayEmotionDistribution
            emotionGroups={stats.emotionGroups}
            records={todayEmotions}
            participatedStudents={stats.participatedStudents || 0}
            dayWord={dayWord}
          />
        </div>

        <div className="dashboard-card today-nonparticipants-card">
          <h3 className="today-section-title">
            <i className="bx bx-user-x" /> 미참여 학생
            <span className="count-badge">{notParticipated.length}명</span>
          </h3>
          <div className="student-list student-grid-3">
            {notParticipated.length > 0 ? (
              notParticipated.map((s) => (
                <StudentNotParticipated key={`${s.number}-${s.name}`} student={s} />
              ))
            ) : totalStudents === 0 ? (
              <p className="empty-message">📝 등록된 학생이 없습니다.</p>
            ) : (
              <p className="empty-message">모든 학생이 참여했습니다! 🎉</p>
            )}
          </div>
        </div>
      </div>

      <div className="counseling-two-column-grid">
        <div className="counseling-requests-section">
          <h3 className="section-title">
            <i className="bx bx-message-dots" /> {dayWord} 상담 신청 학생
            <span className="alert-count">{counselingRequests.length}</span>
          </h3>
          <div className="counseling-requests-grid-compact">
            {counselingRequests.length > 0 ? (
              counselingRequests.map((req) => (
                <CounselingRequestCard key={req.id} request={req} getStudentEmoji={getStudentEmoji} onScheduleFromToday={onScheduleFromToday} />
              ))
            ) : (
              <div className="empty-counseling-message">{dayWord} 상담 신청한 학생이 없습니다.</div>
            )}
          </div>
        </div>

        <div className="scheduled-counseling-section">
          <h3 className="section-title">
            <i className="bx bx-calendar-check" /> {dayWord} 예정된 상담
            <span className="alert-count" id="scheduled-counseling-count">{sortedScheduledCounselings.length}</span>
          </h3>
          <div className="scheduled-counseling-list" id="scheduled-counseling-container">
            {sortedScheduledCounselings.length > 0 ? (
              sortedScheduledCounselings.map((session) => (
                <ScheduledCounselingCard key={session.id} session={session} />
              ))
            ) : (
              <div className="empty-scheduled-message">
                <p>📅 {dayWord} 예정된 상담이 없습니다.</p>
                <p style={{ fontSize: '0.9em', marginTop: 4, color: '#666' }}>상담 신청을 승인하면 예정된 상담으로 표시됩니다.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="ai-chat-students-section">
        <h3 className="section-title">
          <i className="bx bx-bot" /> AI 마음돌봄이와 대화한 학생
          <span className="alert-count" id="ai-chat-count">{sortedAiChatSessions.length}</span>
        </h3>
        <div className="ai-chat-students-grid" id="ai-chat-students-container">
          {sortedAiChatSessions.length > 0 ? (
            sortedAiChatSessions.map((session) => (
              <AIChatStudentCard key={session.id} session={session} />
            ))
          ) : (
            <div className="empty-ai-chat-message">
              <p>🤖 {dayWord} AI 마음돌봄이와 대화한 학생이 없습니다.</p>
              <p style={{ fontSize: '0.9em', marginTop: 8 }}>학생들이 감정을 기록한 후 "다른 도움이 필요해요"를 선택하면 AI 상담을 이용할 수 있습니다.</p>
            </div>
          )}
        </div>
      </div>

      <div className="ai-recommendation-section">
        <div className="section-header">
          <h3 className="section-title">
            <i className="bx bx-brain" /> {dayWord}의 AI 학급활동 추천
            <span className="ai-badge">AI</span>
          </h3>
          {aiRequested ? (
            <button className="btn btn-secondary btn-refresh" type="button" onClick={onRefreshAI}>
              <i className="bx bx-refresh" /> 새로운 추천
            </button>
          ) : (
            <button
              className="btn ai-recommendation-request-button"
              type="button"
              disabled={!hasEmotions}
              onClick={requestAIRecommendation}
            >
              <i className="bx bx-sparkles" /> 학급활동 추천받기
            </button>
          )}
        </div>
        {aiRequested ? (
          <div id="ai-recommendation-content" className="ai-recommendation-content">
            <div className="loading-recommendation">
              <div className="loading-spinner" />
              <p>{dayWord} 학생들의 감정을 분석하여 맞춤형 활동을 추천하고 있습니다...</p>
            </div>
          </div>
        ) : (
          <div className="ai-recommendation-request">
            <div>
              <strong>{hasEmotions ? `${dayWord}의 감정 기록을 바탕으로 활동을 추천합니다.` : `${dayWord} 기록된 감정이 없습니다.`}</strong>
              <p>{hasEmotions ? '교사가 요청할 때만 AI 분석을 시작합니다.' : '학생의 감정 기록이 생기면 추천을 요청할 수 있습니다.'}</p>
            </div>
          </div>
        )}
      </div>

      <div className="today-emotion-cards-section">
        <h3 className="section-title">
          <i className="bx bx-smile" /> {dayWord}의 감정 기록
          <span className="alert-count">{sortedTodayEmotions.length}</span>
        </h3>
        <div className="today-emotion-cards-grid">
          {sortedTodayEmotions.length > 0 ? (
            sortedTodayEmotions.map((record) => (
              <StudentEmotionRecordCard
                key={record.id ?? `${record.studentNumber}-${record.emotion}`}
                record={record}
              />
            ))
          ) : (
            <div className="empty-ai-chat-message">
              <p>😊 {dayWord} 기록된 감정이 없습니다.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function TeacherTodayViewManaged({ teacherInfo }) {
  const [selectedDate, setSelectedDate] = useState(() => todayKeyKST());
  const hookData = useTeacherTodayData(teacherInfo, selectedDate);

  useEffect(() => {
    if (hookData.loading) return;
    window.currentStats = hookData.stats;
    window.currentEmotions = hookData.todayEmotions;
  }, [hookData.loading, hookData.stats, hookData.todayEmotions]);

  // 처음 한 번만 전체 로딩 화면을 보여준다. 날짜를 옮길 때마다 헤더까지 스피너로
  // 바뀌면 날짜 버튼이 사라지고 화면이 위로 튀어, 연속으로 넘겨볼 수가 없었다.
  if (hookData.loading && !hookData.hasLoaded) {
    return (
      <div className="today-dashboard" style={{ minHeight: 'calc(100vh - 250px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: '#666' }}>
          <div className="loading-spinner" />
          <p style={{ marginTop: 12 }}>데이터를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (hookData.error) {
    return (
      <div className="today-dashboard" style={{ minHeight: 'calc(100vh - 250px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: '#d32f2f' }}>
          <p>{hookData.error}</p>
          <button className="btn btn-secondary" type="button" onClick={hookData.refetch}>다시 시도</button>
        </div>
      </div>
    );
  }

  const todayKey = todayKeyKST();
  const onPrevDate = () => setSelectedDate(prev => shiftDateKey(prev, -1));
  const onNextDate = () => setSelectedDate(prev => shiftDateKey(prev, 1));
  const onToday = () => setSelectedDate(todayKeyKST());

  return (
    <TeacherTodayView
      todayLabel={formatDateKoreanWithDay(selectedDate)}
      stats={hookData.stats}
      alerts={hookData.alerts}
      counselingRequests={hookData.counselingRequests}
      aiChatCount={hookData.aiChatSessions.length}
      hasEmotions={hookData.todayEmotions.length > 0}
      todayEmotions={hookData.todayEmotions}
      aiChatSessions={hookData.aiChatSessions}
      scheduledCounselings={hookData.scheduledCounseling}
      onPrevDate={onPrevDate}
      onNextDate={onNextDate}
      onDateClick={() => {}}
      dayWord={dayWordFor(selectedDate, todayKey)}
      isToday={selectedDate === todayKey}
      onToday={onToday}
      isLoading={hookData.loading}
    />
  );
}
