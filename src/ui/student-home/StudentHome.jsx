import React, { useEffect, useState } from 'react';
import { testCollections } from '../../data/collections.js';
import { useAppState } from '../../app/AppStateContext.jsx';
import { getEmotionIcon } from '../../app/legacy-utils-classic.js';
import { useStudentHomeData } from './useStudentHomeData.js';
import { openStudentModule, installKfdOpenModuleGuard } from './open-module.js';
import { LevelUpOverlay } from './LevelUpOverlay.jsx';
import './student-home.css';

// student-dashboard-classic.js applyUserAvatar의 아바타 id→이모지 매핑과 동일(읽기 전용 복제).
const AVATAR_EMOJIS = {
  explorer: '🧭', scientist: '🔬', artist: '🎨', astronaut: '🚀',
  doctor: '👩‍⚕️', chef: '👨‍🍳', teacher: '👨‍🏫', police: '👮‍♂️',
  musician: '🎵', athlete: '🏃‍♂️', bear: '🐻', gamer: '🎮',
  wizard: '🧙‍♂️', ninja: '🥷', cat: '🐱', dog: '🐶',
};

function useKoreanDate() {
  const [dateStr, setDateStr] = useState('');

  useEffect(() => {
    function format() {
      if (typeof window !== 'undefined' && window.I18n?.formatDate) {
        return window.I18n.formatDate(new Date());
      }
      const today = new Date();
      const days = ['일', '월', '화', '수', '목', '금', '토'];
      return `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일 ${days[today.getDay()]}요일`;
    }

    setDateStr(format());

    const id = window.setInterval(() => setDateStr(format()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  return dateStr;
}

// 학생 대시보드 카드. classic(student-dashboard-classic.js)의 네이티브 클릭 배선과
// 학급별 모듈 숨김(applyStudentModuleVisibility)이 같은 .module-card[data-module]를 읽으므로
// 이 클래스/데이터 속성 계약은 유지해야 한다.
function ModuleCard({ collection, index }) {
  const { icon, i18nKey, title, description, screenId } = collection.ui;

  return (
    <div
      className="module-card"
      data-module={collection.id}
      data-screen={screenId}
      role="button"
      tabIndex={0}
      style={{ '--sh-i': index }}
      onClick={() => openStudentModule(collection.id)}
      onKeyDown={(e) => e.key === 'Enter' && openStudentModule(collection.id)}
    >
      <div className="module-icon">{icon}</div>
      <h2 data-i18n={`modules.${i18nKey}.title`}>{title}</h2>
      <p data-i18n={`modules.${i18nKey}.description`}>{description}</p>
    </div>
  );
}

function QuestItem({ quest, variant }) {
  return (
    <li className={`sh-quest${quest.done ? ' is-done' : ''}`}>
      <span className="sh-quest-icon" aria-hidden="true">{quest.icon}</span>
      <div className="sh-quest-body">
        <p className="sh-quest-title">{quest.title}</p>
        {variant === 'teacher' && quest.message ? (
          <p className="sh-quest-note">“{quest.message}”</p>
        ) : quest.description ? (
          <p className="sh-quest-note">{quest.description}</p>
        ) : null}
      </div>
      {variant === 'teacher' && !quest.done && quest.daysLeft != null ? (
        <span className={`sh-quest-due${quest.daysLeft <= 1 ? ' is-urgent' : ''}`}>
          {quest.daysLeft === 0 ? '오늘까지' : `D-${quest.daysLeft}`}
        </span>
      ) : null}
      <span className="sh-quest-xp">+{quest.xp} XP</span>
      {quest.done ? (
        <span className="sh-quest-done" aria-label="완료">✓ 완료</span>
      ) : (
        <button type="button" className="sh-quest-start" onClick={() => openStudentModule(quest.moduleId)}>
          시작하기
        </button>
      )}
    </li>
  );
}

function formatCounselingLabel(counseling) {
  const date = counseling.ymd || '';
  const [, m, d] = date.split('-');
  const dateLabel = m && d ? `${parseInt(m, 10)}월 ${parseInt(d, 10)}일` : date;
  const time = counseling.time ? ` ${counseling.time}` : '';
  const location = counseling.location || '상담실';
  const teacher = counseling.teacherName ? `${counseling.teacherName} 선생님과 ` : '';
  return `${teacher}상담이 있어요 — 📅 ${dateLabel}${time} · 📍 ${location}`;
}

export function StudentHome() {
  const { currentUser } = useAppState();
  const dateStr = useKoreanDate();
  const { loading, data } = useStudentHomeData(currentUser && currentUser.school ? currentUser : null);

  useEffect(() => {
    installKfdOpenModuleGuard();
  }, []);

  const name = currentUser?.name || '학생';
  const grade = currentUser?.grade;
  const cls = currentUser?.class;
  const number = currentUser?.number;

  let greeting = `안녕하세요, ${name}님!`;
  let studentInfo = grade ? `${grade}학년 ${cls}반 ${number}번` : '';

  if (typeof window !== 'undefined' && typeof window.t === 'function') {
    try {
      greeting = window.t('dashboard.greeting', { name });
      if (grade) {
        studentInfo = window.t('dashboard.studentInfo', { grade, class: cls, number });
      }
    } catch (_) {
      // fall through to defaults
    }
  }

  const avatarEmoji = AVATAR_EMOJIS[currentUser?.avatar] || '😊';
  const studentKey = currentUser?.school ? `${currentUser.school}_${grade}_${cls}_${number}` : '';
  const levelInfo = data?.levelInfo || null;
  const streak = data?.streak || 0;
  const dailyQuests = data?.dailyQuests || [];
  const missionItems = data?.missionItems || [];
  const todayEmotion = data?.todayEmotion || null;
  const counseling = data?.counseling || null;
  const stats = data?.stats || null;

  return (
    <div className="student-home">
      <div className="sh-bg" aria-hidden="true">
        <span className="sh-blob sh-blob-1" />
        <span className="sh-blob sh-blob-2" />
        <span className="sh-blob sh-blob-3" />
      </div>

      {/* classic displayDashboardEmotionStatus()는 '#student-dashboard header'를 찾아 알림을
          주입한다(없으면 조용히 반환). 새 홈은 그 정보를 아래에서 직접 렌더하므로 header
          요소를 쓰지 않는 것으로 주입을 무해화한다. 클래스는 기존 테스트/스타일 호환용. */}
      <section className="sh-hero app-shell__student-header">
        <div className="sh-hero-id">
          <div className="sh-avatar" aria-hidden="true">{avatarEmoji}</div>
          <div className="sh-hero-text">
            <h1 id="dashboard-greeting">{greeting}</h1>
            <p className="sh-hero-meta">
              <span id="student-info">{studentInfo}</span>
              <span className="sh-meta-dot" aria-hidden="true">·</span>
              <span id="current-date">{dateStr}</span>
            </p>
            <div className="sh-hero-chips">
              {streak > 0 ? <span className="sh-chip sh-chip-streak">🔥 {streak}일 연속 기록</span> : null}
              {todayEmotion ? (
                <span className="sh-chip sh-chip-emotion">
                  오늘의 마음 {getEmotionIcon(todayEmotion.emotion)} {todayEmotion.emotion}
                </span>
              ) : null}
              {stats ? <span className="sh-chip sh-chip-badges">🏅 배지 {stats.badgeCount}개</span> : null}
            </div>
          </div>
        </div>

        <div className="sh-level" data-loading={loading ? 'true' : 'false'}>
          <div
            className="sh-level-ring"
            style={{ '--sh-progress': `${levelInfo ? levelInfo.progressPercent : 0}%` }}
          >
            <div className="sh-level-core">
              <span className="sh-level-label">Lv</span>
              <span className="sh-level-value">{levelInfo ? levelInfo.level : '·'}</span>
            </div>
          </div>
          <div className="sh-level-info">
            <p className="sh-level-title">
              {levelInfo ? `${levelInfo.icon} ${levelInfo.title}` : '모험 준비 중...'}
            </p>
            <div className="sh-xp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={levelInfo ? levelInfo.progressPercent : 0}>
              <div className="sh-xp-fill" style={{ width: `${levelInfo ? levelInfo.progressPercent : 0}%` }} />
            </div>
            <p className="sh-xp-text">
              {levelInfo
                ? levelInfo.xpForNext > 0
                  ? `${levelInfo.xpInLevel} / ${levelInfo.xpForNext} XP — 다음 레벨까지 ${levelInfo.xpToNext} XP`
                  : `최고 레벨 달성! 총 ${levelInfo.totalXp} XP`
                : '경험치를 계산하고 있어요'}
            </p>
          </div>
        </div>
      </section>

      {counseling ? (
        <section className="sh-counseling">
          <span className="sh-counseling-icon" aria-hidden="true">💬</span>
          <p>{formatCounselingLabel(counseling)}</p>
        </section>
      ) : null}

      <section className="sh-todo">
        <h2 className="sh-section-title">✅ 오늘의 할 일</h2>
        <div className="sh-todo-groups">
          <div className="sh-todo-group sh-todo-daily">
            <div className="sh-group-head">
              <span className="sh-group-tag">매일 미션</span>
              <span className="sh-group-sub">매일 하면 경험치가 쌓여요</span>
            </div>
            <ul className="sh-quest-list">
              {loading && dailyQuests.length === 0 ? (
                <li className="sh-quest sh-quest-skeleton" aria-hidden="true" />
              ) : (
                dailyQuests.map((q) => <QuestItem key={q.id} quest={q} variant="daily" />)
              )}
            </ul>
          </div>

          <div className="sh-todo-group sh-todo-teacher">
            <div className="sh-group-head">
              <span className="sh-group-tag sh-group-tag-teacher">선생님 미션</span>
              <span className="sh-group-sub">선생님이 우리 반에 내주신 활동</span>
            </div>
            <ul className="sh-quest-list">
              {loading ? (
                <li className="sh-quest sh-quest-skeleton" aria-hidden="true" />
              ) : missionItems.length > 0 ? (
                missionItems.map((m) => <QuestItem key={m.id} quest={m} variant="teacher" />)
              ) : (
                <li className="sh-quest-empty">아직 새로운 미션이 없어요 🌈</li>
              )}
            </ul>
          </div>
        </div>
      </section>

      <section className="sh-modules main-content">
        <h2 className="sh-section-title">🗺️ 마음 탐험 활동</h2>
        <div className="modules-grid" data-react-rendered="true">
          {testCollections.map((c, i) => <ModuleCard key={c.id} collection={c} index={i} />)}
          <ModuleCard
            key="emotion-learning"
            index={testCollections.length}
            collection={{
              id: 'emotion-learning',
              ui: { icon: '📚', i18nKey: 'emotionLearning', screenId: 'emotion-learning', title: '감정 학습하기', description: '감정 단어를 배워봐요' },
            }}
          />
        </div>
      </section>

      <div className="dashboard-footer">
        <button id="student-profile-btn" className="btn" data-i18n="dashboard.myRecords" type="button">
          내 기록 보기
        </button>
        <button id="student-dashboard-logout-btn" className="btn btn-secondary" data-i18n="dashboard.logout" type="button">
          로그아웃
        </button>
      </div>

      <LevelUpOverlay levelInfo={loading ? null : levelInfo} studentKey={studentKey} />
    </div>
  );
}
