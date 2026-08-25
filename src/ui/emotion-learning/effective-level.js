/*
 * 학생 효과 감정 레벨(effective level) 래퍼.
 *
 * 감정 학습하기는 예전부터 "익히면 감정 나침반에서 고를 수 있어요"라고 약속했지만,
 * 나침반은 학급 레벨(classSettings.emotionLevel)만 봤다. 이 래퍼는 classic이 쓰는
 * window.getClassEmotionLevel(class-emotion-level-classic.js가 노출, 수정 금지 파일)을
 * KFD openModule 가드와 같은 방식으로 감싸, **학생 본인 학급 조회에 한해**
 * max(학급 레벨, 학생이 통과한 레벨 + 1)에 학생이 개별 학습한 단어 목록을 함께 돌려준다.
 * 감정 카탈로그는 학급 공통 단어에 이 목록만 더하므로 학생마다 실제 학습한 단어를 바로 쓸 수 있다.
 *
 * 교사/관리자 세션과 다른 학급 조회는 원본 결과를 그대로 통과시켜 영향이 없다.
 * 실패 시에도 원본 값으로 폴백한다(동작 보존).
 */
import { AppState } from '../../app/app-classic.js';
import { MAX_LEVEL } from '../../data/emotion-catalog.js';
import { bestCompletedLevel } from '../../data/emotion-learning-progress.js';
import { fetchStudentEmotionLearningProgress } from '../../data/emotion-learning-progress-repository.js';
import { learnedNames } from '../../data/emotion-word-progress.js';
import { fetchStudentWordProgress } from '../../data/emotion-word-progress-repository.js';
import { fetchClassEmotionInfo } from '../../data/class-settings-repository.js';
import { EMOTION_CURRICULUM_MODES } from '../../data/class-settings.js';
import { db, doc, collection, query, where, getDoc, getDocs, setDoc } from '../../app/firebase.js';

const fsDeps = { db, doc, collection, query, where, getDoc, getDocs, setDoc };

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

/*
 * 2026-08-26: legacy 분기를 없앴다(모든 학급이 순차 학습). 잠금은 모드가 아니라
 * lockCompass 스위치가 정한다 — 안 넘기면 예전 PREPARING 모드에서 유도해 동작을 보존한다.
 */
export function buildStudentEmotionAccess(
  baseLevel, passedLevel, words,
  curriculumMode = EMOTION_CURRICULUM_MODES.ACTIVE, startLevel = 1, lockCompass,
) {
  const start = Math.max(1, parseInt(startLevel, 10) || 1);
  const locked = typeof lockCompass === 'boolean'
    ? lockCompass
    : curriculumMode === EMOTION_CURRICULUM_MODES.PREPARING;
  const effectiveLevel = Math.min(MAX_LEVEL, Math.max(Number(baseLevel) || 1, passedLevel || 1));
  const access = new Number(effectiveLevel);
  access.curriculumMode = curriculumMode;
  access.lockCompass = locked;
  // 잠금은 학급 단위로 켜지만 해제는 학생 단위다 — 시작 단계를 마친 학생부터 곧바로
  // 감정 나침반이 열린다(2026-07-27 사용자 요청). 아직 못 배운 학생만 잠긴 채로 이어간다.
  access.initialLearningRequired = locked && !(passedLevel >= start);
  // 학급이 몇 단계부터 시작하는지 — 그 아래 단계는 배울 대상이 아니다.
  access.startLevel = start;
  access.learnedEmotionNames = access.initialLearningRequired ? [] : learnedNames(words);
  return access;
}

async function studentEmotionAccess(baseLevel, user) {
  const identity = { school: user.school, grade: user.grade, class: user.class, number: user.number };
  const [passed, words, info] = await Promise.all([
    studentPassedLevel(user),
    fetchStudentWordProgress(identity, fsDeps),
    fetchClassEmotionInfo(identity, fsDeps),
  ]);
  return buildStudentEmotionAccess(
    baseLevel, passed, words, info.curriculumMode, info.startLevel, info.lockCompass,
  );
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
        return await studentEmotionAccess(base, u);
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
