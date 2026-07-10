/*
 * 학생 효과 감정 레벨(effective level) 래퍼.
 *
 * 감정 학습하기는 예전부터 "익히면 감정 나침반에서 고를 수 있어요"라고 약속했지만,
 * 나침반은 학급 레벨(classSettings.emotionLevel)만 봤다. 이 래퍼는 classic이 쓰는
 * window.getClassEmotionLevel(class-emotion-level-classic.js가 노출, 수정 금지 파일)을
 * KFD openModule 가드와 같은 방식으로 감싸, **학생 본인 학급 조회에 한해**
 * max(학급 레벨, 학생이 통과한 레벨 + 1)을 돌려준다.
 * (통과 기록 level=L은 "L+1 단어를 전부 배움"을 뜻한다 — emotionLearningProgress 기존 의미.)
 *
 * 교사/관리자 세션과 다른 학급 조회는 원본 결과를 그대로 통과시켜 영향이 없다.
 * 실패 시에도 원본 값으로 폴백한다(동작 보존).
 */
import { AppState } from '../../app/app-classic.js';
import { MAX_LEVEL } from '../../data/emotion-catalog.js';
import { bestCompletedLevel } from '../../data/emotion-learning-progress.js';
import { fetchStudentEmotionLearningProgress } from '../../data/emotion-learning-progress-repository.js';
import { db, doc, collection, query, where, getDocs, setDoc } from '../../app/firebase.js';

const fsDeps = { db, doc, collection, query, where, getDocs, setDoc };

function sameClass(a, b) {
  return String(a) === String(b);
}

async function studentPassedLevel(user) {
  const records = await fetchStudentEmotionLearningProgress({
    school: user.school, grade: user.grade, class: user.class, number: user.number,
  }, fsDeps);
  const best = bestCompletedLevel(records);
  return best ? best.level : 0;
}

export function installStudentEffectiveEmotionLevel() {
  if (typeof window === 'undefined') return false;

  const tryWrap = () => {
    const original = window.getClassEmotionLevel;
    if (typeof original !== 'function' || original.__studentEffective) return false;

    async function effectiveGetClassEmotionLevel(school, grade, cls, ...rest) {
      const base = await original.call(this, school, grade, cls, ...rest);
      try {
        const u = AppState.currentUser;
        if (!u || u.isTeacher || u.isAdmin || !u.number) return base;
        if (!sameClass(u.school, school) || !sameClass(u.grade, grade) || !sameClass(u.class, cls)) return base;
        const passed = await studentPassedLevel(u);
        if (!Number.isFinite(passed) || passed <= 0) return base;
        return Math.min(MAX_LEVEL, Math.max(base, passed + 1));
      } catch (e) {
        console.warn('학생 효과 감정 레벨 계산 실패(학급 레벨 사용):', e);
        return base;
      }
    }
    effectiveGetClassEmotionLevel.__studentEffective = true;
    window.getClassEmotionLevel = effectiveGetClassEmotionLevel;
    return true;
  };

  if (tryWrap()) return true;
  // 원본이 아직 로드 전이면 다음 틱에 한 번 더(모듈 그래프 로드 순서 방어).
  setTimeout(tryWrap, 0);
  return false;
}
