/*
 * 학생 홈 "오늘의 할 일" 빌더(순수).
 * - 매일 미션: 감정나침반 오늘 기록 + (학급 감정 레벨 미통과 시) 감정 단어 배우기.
 * - 선생님 미션: classMissions 문서 → 검사 기록(YMD ≥ startDate)으로 완료 판정.
 *   relationship은 일 단위 날짜가 없어(month만) YM 기준으로 판정한다.
 * 설계: docs/superpowers/specs/2026-07-10-student-home-gamification-design.md
 */
import { getCollection } from './collections.js';
import { bestCompletedLevel } from './emotion-learning-progress.js';
import { XP_RULES } from './student-xp.js';

export function buildDailyQuests({ emotions, todayYmd, learningProgress, classLevel } = {}) {
  const quests = [];

  const emotionAdapter = getCollection('emotion');
  const doneToday = (emotions || []).some((e) => emotionAdapter.getYMD(e) === todayYmd);
  quests.push({
    id: 'emotion-today',
    moduleId: 'emotion',
    icon: '🧭',
    title: '오늘 마음 기록하기',
    description: '감정나침반으로 지금 기분을 남겨요',
    xp: XP_RULES.emotionRecord,
    done: doneToday,
  });

  const level = parseInt(classLevel, 10);
  if (Number.isFinite(level) && level >= 1) {
    const best = bestCompletedLevel(learningProgress);
    quests.push({
      id: 'emotion-learning',
      moduleId: 'emotion-learning',
      icon: '📚',
      title: `감정 단어 배우기 — 레벨 ${level}`,
      description: '새 감정 단어를 배우고 퀴즈에 도전해요',
      xp: XP_RULES.learningLevelPassed,
      done: best !== null && best.level >= level,
    });
  }

  return quests;
}

function missionDone(mission, records) {
  const adapter = getCollection(mission.testId);
  if (!adapter) return false;
  const start = String(mission.startDate || '');
  if (mission.testId === 'relationship') {
    const startYm = start.substring(0, 7);
    return (records || []).some((r) => {
      const ym = adapter.getYM(r);
      return typeof ym === 'string' && ym.length >= 7 && ym >= startYm;
    });
  }
  return (records || []).some((r) => {
    const ymd = adapter.getYMD(r);
    return typeof ymd === 'string' && ymd.length >= 10 && ymd >= start;
  });
}

function daysBetween(fromYmd, toYmd) {
  const from = new Date(`${fromYmd}T00:00:00`);
  const to = new Date(`${toYmd}T00:00:00`);
  return Math.round((to - from) / (24 * 60 * 60 * 1000));
}

export function buildTeacherMissionItems({ missions, tests, emotions, todayYmd } = {}) {
  const items = [];
  for (const mission of missions || []) {
    const adapter = getCollection(mission.testId);
    if (!adapter) continue; // 알 수 없는 검사는 표시하지 않는다(안전)
    if (mission.dueDate && String(mission.dueDate) < String(todayYmd)) continue; // 마감 지난 미션 숨김

    const records = mission.testId === 'emotion' ? emotions : tests?.[mission.testId];
    // 표시 XP는 파생 XP 규칙과 일치시킨다(감정 10 / 고민 15 / 그 외 검사 30).
    const xp = mission.testId === 'emotion'
      ? XP_RULES.emotionRecord
      : mission.testId === 'worry'
        ? XP_RULES.worryPost
        : XP_RULES.testComplete;
    items.push({
      id: mission.id,
      testId: mission.testId,
      moduleId: mission.testId,
      icon: adapter.ui.icon,
      title: adapter.ui.title,
      message: mission.message || '',
      dueDate: mission.dueDate || '',
      daysLeft: mission.dueDate ? daysBetween(todayYmd, mission.dueDate) : null,
      xp,
      done: missionDone(mission, records),
    });
  }
  return items;
}
