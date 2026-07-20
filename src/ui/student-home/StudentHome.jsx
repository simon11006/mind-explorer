import React, { useEffect, useState } from 'react';
import { useAppState } from '../../app/AppStateContext.jsx';
import { getEmotionIcon } from '../../app/legacy-utils-classic.js';
import { useStudentHomeData } from './useStudentHomeData.js';
import { openStudentModule, installKfdOpenModuleGuard } from './open-module.js';
import { LevelUpOverlay } from './LevelUpOverlay.jsx';
import { ClassExplorerRanking } from './ClassExplorerRanking.jsx';
import { StudentHomeSiteIcon } from './StudentHomeSiteIcon.jsx';
import { resolveStudentHeaderBackground } from '../../data/student-header-backgrounds.js';
import { XP_RULES } from '../../data/student-xp.js';
import { recordStudentDailyActivity } from '../../data/student-daily-activity-repository.js';
import { db, doc, setDoc } from '../../app/firebase.js';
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

function MissionRow({ mission, variant, onOpen }) {
  const isExternal = mission.type === 'link';
  const note = variant === 'teacher'
    ? (mission.message ? `“${mission.message}”` : mission.description || '')
    : (mission.done ? '' : mission.description || '');

  return (
    <li className={`sh-mission${mission.done ? ' is-done' : ''}`}>
      <button
        type="button"
        className="sh-mission-row"
        onClick={() => {
          if (mission.done) return;
          onOpen?.(mission);
          if (isExternal) window.open(mission.url, '_blank', 'noopener,noreferrer');
          else openStudentModule(mission.moduleId);
        }}
        disabled={mission.done}
      >
        {variant === 'daily' ? <span className="sh-mission-icon" aria-hidden="true">{mission.icon}</span> : null}
        {variant === 'teacher' ? <span className="sh-mission-tag is-teacher">{isExternal ? '사이트' : '검사'}</span> : null}
        <span className="sh-mission-main">
          <span className="sh-mission-title">{mission.title}</span>
          {note ? <span className="sh-mission-note">{note}</span> : null}
        </span>
        {variant === 'teacher' && !mission.done && mission.daysLeft != null ? (
          <span className={`sh-mission-due${mission.daysLeft <= 1 ? ' is-urgent' : ''}`}>
            {mission.daysLeft === 0 ? '오늘까지' : `D-${mission.daysLeft}`}
          </span>
        ) : null}
        {mission.xp > 0 ? <span className="sh-mission-xp">+{mission.xp} XP</span> : null}
        {mission.done
          ? <span className="sh-mission-check" aria-label="완료">✓</span>
          : <span className="sh-mission-go" aria-hidden="true">›</span>}
      </button>
    </li>
  );
}

function TeacherSiteTile({ site }) {
  return (
    <li className="sh-site-item">
      <button
        type="button"
        className="sh-site-tile"
        onClick={() => window.open(site.url, '_blank', 'noopener,noreferrer')}
        title={`${site.title} 새 창에서 열기`}
      >
        <StudentHomeSiteIcon icon={site.icon} customIcon={site.customIcon} url={site.url} className="sh-site-icon" />
        <span className="sh-site-title">{site.title}</span>
        {site.daysLeft != null ? (
          <span className={`sh-site-due${site.daysLeft <= 1 ? ' is-urgent' : ''}`}>
            {site.daysLeft === 0 ? '오늘까지' : `D-${site.daysLeft}`}
          </span>
        ) : null}
      </button>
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
  const { loading, data, refetch } = useStudentHomeData(currentUser && currentUser.school ? currentUser : null);
  const [worryVisited, setWorryVisited] = useState(false);
  const [rankingOpen, setRankingOpen] = useState(false);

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
  useEffect(() => {
    setWorryVisited(Boolean(data?.worryVisitedToday));
  }, [data?.worryVisitedToday, studentKey]);

  const dailyQuests = (data?.dailyQuests || []).map((quest) => (
    quest.completion === 'daily-visit' ? { ...quest, done: worryVisited } : quest
  ));
  const missionItems = data?.missionItems || [];
  const homeItems = data?.homeItems || [];
  const todayEmotion = data?.todayEmotion || null;
  const counseling = data?.counseling || null;
  const stats = data?.stats || null;

  const missionTotal = dailyQuests.length;
  const missionDone = dailyQuests.filter((q) => q.done).length;
  const timedByModule = new Map(missionItems.filter((item) => item.moduleId).map((item) => [item.moduleId, item]));
  const representedMissionIds = new Set();
  const teacherItems = homeItems.map((item) => {
    const timed = item.moduleId ? timedByModule.get(item.moduleId) : null;
    if (!timed) return item;
    representedMissionIds.add(timed.id);
    return { ...item, ...timed, key: item.key };
  }).concat(missionItems.filter((item) => !representedMissionIds.has(item.id)));
  const teacherSites = teacherItems.filter((item) => item.type === 'link');
  const teacherActivities = teacherItems.filter((item) => item.type !== 'link');

  const hasTeacherItems = !loading && teacherItems.length > 0;
  const headerBackground = resolveStudentHeaderBackground(currentUser?.headerBackground);

  async function openDailyMission(mission) {
    if (mission.completion !== 'daily-visit' || !data?.todayYmd || worryVisited) return;
    setWorryVisited(true);
    try {
      await recordStudentDailyActivity(
        { ...currentUser, number },
        'worryVisit',
        data.todayYmd,
        XP_RULES.worryVisit,
        { db, doc, setDoc },
      );
      refetch?.();
    } catch (error) {
      console.warn('고민망원경 방문 XP 기록 실패:', error);
    }
  }

  return (
    <div className={`student-home${hasTeacherItems ? ' has-teacher-items' : ''}`}>
      {/* classic displayDashboardEmotionStatus()는 '#student-dashboard header'를 찾아 알림을
          주입한다(없으면 조용히 반환). 새 홈은 그 정보를 아래에서 직접 렌더하므로 header
          요소를 쓰지 않는 것으로 주입을 무해화한다. 클래스는 기존 테스트/스타일 호환용. */}
      <section className="sh-top-card" style={{ '--sh-header-background': `url(${headerBackground.image})` }}>
        <div className="sh-hero app-shell__student-header">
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
                {!loading && missionTotal > 0 ? (
                  <span className={`sh-chip sh-chip-mission${missionDone === missionTotal ? ' is-all-done' : ''}`}>
                    {missionDone === missionTotal ? '🎉 오늘 미션 완료!' : `✅ 오늘 미션 ${missionDone}/${missionTotal}`}
                  </span>
                ) : null}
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
        </div>

        {/* 마음 친구(펫): 합쳐진 헤더의 오른쪽에서 현재 XP와 다음 진화를 보여준다. */}
        <div className="sh-level" data-loading={loading ? 'true' : 'false'}>
          <div
            className="sh-level-ring"
            style={{ '--sh-progress': `${levelInfo ? levelInfo.progressPercent : 0}%` }}
            role="progressbar"
            aria-label="현재 레벨 경험치"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={levelInfo ? levelInfo.progressPercent : 0}
          >
            <div className="sh-level-core">
              <span className="sh-pet" aria-hidden="true">{levelInfo ? levelInfo.icon : '🥚'}</span>
              <span className="sh-level-value">Lv.{levelInfo ? levelInfo.level : '·'}</span>
            </div>
          </div>
          <div className="sh-level-info">
            <p className="sh-level-title">
              {levelInfo ? `내 마음 친구 · ${levelInfo.title}` : '마음 친구가 오고 있어요...'}
            </p>
            {levelInfo?.story ? <p className="sh-pet-story">{levelInfo.story}</p> : null}
            <p className="sh-xp-text">
              {levelInfo
                ? levelInfo.xpForNext > 0
                  ? `${levelInfo.xpInLevel} / ${levelInfo.xpForNext} XP — 다음 레벨까지 ${levelInfo.xpToNext} XP`
                  : `최고 레벨 달성! 총 ${levelInfo.totalXp} XP`
                : '경험치를 계산하고 있어요'}
            </p>
            {levelInfo?.nextEvolution ? (
              <p className="sh-evolution-hint">
                {levelInfo.nextEvolution.icon} Lv.{levelInfo.nextEvolution.level} 달성 시 <strong>{levelInfo.nextEvolution.title}</strong> 진화
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {counseling ? (
        <section className="sh-counseling">
          <span className="sh-counseling-icon" aria-hidden="true">💬</span>
          <p>{formatCounselingLabel(counseling)}</p>
        </section>
      ) : null}

      {hasTeacherItems ? (
        <section className="sh-teacher-activities">
          <div className="sh-section-head">
            <div>
              <h2 className="sh-section-title"><i className="bx bx-star" aria-hidden="true" /> 선생님의 추천 활동</h2>
            </div>
            <span className="sh-teacher-count">{teacherItems.length}개</span>
          </div>
          {teacherActivities.length ? (
            <ul className="sh-mission-list sh-teacher-list">
              {teacherActivities.map((mission) => <MissionRow key={mission.key || mission.id} mission={mission} variant="teacher" />)}
            </ul>
          ) : null}
          {teacherSites.length ? (
            <div className={`sh-site-section${teacherActivities.length ? ' has-activities' : ''}`}>
              <p className="sh-site-section-title">참고 사이트</p>
              <ul className="sh-site-grid" aria-label="선생님 추천 사이트">
                {teacherSites.map((site) => <TeacherSiteTile key={site.key || site.id} site={site} />)}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="sh-todo">
        <div className="sh-section-head">
          <h2 className="sh-section-title">✅ 오늘의 미션</h2>
          {!loading && missionTotal > 0 ? (
            <span className="sh-todo-progress">{missionDone} / {missionTotal} 완료</span>
          ) : null}
        </div>
        <ul className="sh-mission-list">
          {loading ? (
            <li className="sh-mission sh-mission-skeleton" aria-hidden="true" />
          ) : (
            <>
              {dailyQuests.map((q) => <MissionRow key={q.id} mission={q} variant="daily" onOpen={openDailyMission} />)}
              {missionTotal === 0 ? <li className="sh-mission-empty">오늘은 미션이 없어요 🌈</li> : null}
            </>
          )}
        </ul>
      </section>

      {/* 검사류는 선생님 미션으로만 진행한다. 고민망원경은 오늘의 방문 미션으로 옮기고,
          하단에는 학급의 레벨 성장을 함께 보는 탐험대 순위를 둔다. */}
      <div className="dashboard-footer">
        <button
          type="button"
          className="btn sh-quick-ranking"
          onClick={() => setRankingOpen(true)}
        >
          마음 탐험 순위
        </button>
        <button id="student-profile-btn" className="btn" data-i18n="dashboard.myRecords" type="button">
          📖 내 기록 보기
        </button>
        <button id="student-dashboard-logout-btn" className="btn btn-secondary" data-i18n="dashboard.logout" type="button">
          로그아웃
        </button>
      </div>

      {rankingOpen && currentUser ? (
        <ClassExplorerRanking
          identity={{ school: currentUser.school, grade, class: cls }}
          currentNumber={number}
          onClose={() => setRankingOpen(false)}
        />
      ) : null}

      <LevelUpOverlay levelInfo={loading ? null : levelInfo} studentKey={studentKey} />
    </div>
  );
}
