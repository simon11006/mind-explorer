/*
 * 고민망원경 "방문" XP — 예전엔 미션 카드를 클릭하는 순간(모듈이 열리기도 전에) 지급됐다.
 * 클릭만 하고 바로 나가는 학생이 많다는 교사 피드백에 따라, 실제로 글 하나를 읽었을 때
 * (WorryPostDetail이 글을 성공적으로 불러왔을 때)로 지급 시점을 옮긴다.
 * recordStudentDailyActivity가 학생+활동+날짜로 결정적 문서 id를 쓰므로, 하루에 여러 글을
 * 읽어도 중복 적립되지 않는다(기존과 동일한 하루 1회 규칙).
 */
import { recordStudentDailyActivity } from './student-daily-activity-repository.js';
import { XP_RULES } from './student-xp.js';

function isStudentUser(user) {
  return !!(user && !user.isTeacher && !user.isAdmin
    && user.school && user.grade && user.class && user.number);
}

function todayYmdLocal(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export async function recordWorryPostReadXp(user, deps, { now = new Date() } = {}) {
  if (!isStudentUser(user)) return false;
  try {
    await recordStudentDailyActivity(user, 'worryVisit', todayYmdLocal(now), XP_RULES.worryVisit, deps);
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('maum:worry-visit-recorded'));
    }
    return true;
  } catch (error) {
    console.warn('고민망원경 방문 XP 기록 실패:', error);
    return false;
  }
}
