/*
 * 학생 홈 "오늘의 할 일" 빌더(순수).
 * - 매일 미션: 감정나침반 오늘 기록 + (학급 감정 레벨 미통과 시) 감정 단어 배우기.
 * - 선생님 활동: 검사 완료 판정 또는 교사가 지정한 외부 사이트 링크.
 *   relationship은 일 단위 날짜가 없어(month만) YM 기준으로 판정한다.
 * 설계: docs/superpowers/specs/2026-07-10-student-home-gamification-design.md
 */
import { getCollection } from './collections.js';
import { XP_RULES } from './student-xp.js';
import { wordsLearnedOn } from './emotion-word-progress.js';
import { STUDENT_HOME_QUEST_IDS } from './student-home-config.js';

/*
 * 매일 미션: 오늘 마음 기록, 감정 단어 학습, 고민망원경 하루 방문.
 * learnedWords: emotionWordProgress의 { 이름: 'YYYY-MM-DD' } 맵.
 * remainingWordCount: 지금 배울 수 있는 풀에서 아직 안 배운 단어 수(훅이 계산).
 * questIds: 교사가 "학생 화면 구성"에서 정한 미션 id 순서. null이면 기본 전체 노출.
 *   (교사 설정은 위 런타임 조건 위에 덧씌우는 필터다 — 교사가 넣어도 조건을 못 채우면 안 나온다.)
 */
export function buildDailyQuests({
  emotions, todayYmd, classLevel, learnedWords, remainingWordCount, emotionLocked = false, questIds = null,
} = {}) {
  const quests = [];

  const emotionAdapter = getCollection('emotion');
  const doneToday = (emotions || []).some((e) => emotionAdapter.getYMD(e) === todayYmd);
  if (!emotionLocked) {
    quests.push({
      id: 'emotion-today',
      moduleId: 'emotion',
      icon: '🧭',
      title: '오늘 마음 기록하기',
      description: '감정나침반으로 지금 기분을 남겨요',
      xp: XP_RULES.emotionRecord,
      done: doneToday,
    });
  }

  // 배울 단어가 남아 있을 때만 학습 미션을 노출한다 — 다 배운 학생에게
  // "모두 배웠어요" 완료 행을 보여주는 건 할 일이 아니라 소음이다(2026-07-11 피드백).
  const level = parseInt(classLevel, 10);
  const remaining = Number.isFinite(remainingWordCount) ? remainingWordCount : 0;
  if (Number.isFinite(level) && level >= 1 && remaining > 0) {
    const learnedToday = wordsLearnedOn(learnedWords, todayYmd).length;
    quests.push({
      id: 'emotion-learning',
      moduleId: 'emotion-learning',
      icon: '📚',
      // 학급 단계가 3이어도 학생마다 실제로 배우는 단계가 다르다(순차 학습).
      // 지금 자기가 어느 단계를 하고 있는지 제목에서 바로 보이게 한다(2026-08-25 요청).
      title: `감정 단어 배우기 (${level}단계)`,
      description: learnedToday > 0
        ? `오늘 ${learnedToday}개 배웠어요 · ${remaining}개 더 배우면 ${level}단계 끝!`
        : `새 단어 ${remaining}개가 기다리고 있어요`,
      xp: XP_RULES.learnedWord,
      // 완료 기준은 교사 화면(단계별 미완료 명단)과 같은 "이 단계를 다 배웠는가"다.
      // 예전 기준은 '오늘 1개라도 배웠는가'여서, 1개만 배워도 학생 홈에서는 완료(가운데 줄)로
      // 보이는데 교사 화면에는 미완료로 남았다. 게다가 완료된 줄은 눌리지 않아(StudentHome의
      // MissionRow disabled) 그날은 더 배울 수도 없었다(2026-08-26 문의).
      // 다 배우면 위 remaining > 0 조건에서 미션 자체가 사라진다.
      done: remaining === 0,
    });
  }

  quests.push({
    id: 'worry-friends',
    moduleId: 'worry',
    icon: '👀',
    title: '친구들의 고민 살펴보기',
    description: '고민망원경에서 친구들의 이야기를 읽어봐요',
    xp: XP_RULES.worryVisit,
    done: false,
    completion: 'daily-visit',
  });

  // 교사가 정한 순서/구성이 있으면 그대로 따른다. 없으면(null) 지금까지의 기본 순서.
  const order = Array.isArray(questIds) ? questIds : STUDENT_HOME_QUEST_IDS;
  const byId = new Map(quests.map((quest) => [quest.id, quest]));
  return order.flatMap((id) => (byId.has(id) ? [byId.get(id)] : []));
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
    const isLink = mission.type === 'link';
    if (isLink) {
      if (!mission.url || !mission.title) continue;
      if (mission.dueDate && String(mission.dueDate) < String(todayYmd)) continue;
      items.push({
        id: mission.id,
        type: 'link',
        icon: '🔗',
        title: mission.title,
        url: mission.url,
        message: mission.message || '',
        dueDate: mission.dueDate || '',
        daysLeft: mission.dueDate ? daysBetween(todayYmd, mission.dueDate) : null,
        xp: 0,
        done: false,
      });
      continue;
    }
    const adapter = getCollection(mission.testId);
    if (!adapter) continue; // 알 수 없는 검사는 표시하지 않는다(안전)
    if (mission.dueDate && String(mission.dueDate) < String(todayYmd)) continue; // 마감 지난 미션 숨김

    const records = mission.testId === 'emotion' ? emotions : tests?.[mission.testId];
    // 표시 XP는 파생 XP 규칙과 일치시킨다(감정 10 / 고민 글 5 / 그 외 검사 30).
    const xp = mission.testId === 'emotion'
      ? XP_RULES.emotionRecord
      : mission.testId === 'worry'
        ? XP_RULES.worryPost
        : XP_RULES.testComplete;
    items.push({
      id: mission.id,
      type: 'test',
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
