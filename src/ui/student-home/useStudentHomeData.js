/*
 * 학생 홈 데이터 훅 — XP/레벨/스트릭/오늘의 할 일/선생님 미션/상담 알림을 한 번에.
 * 모든 값은 기존 Firestore 기록에서 파생 계산(쓰기 없음). 부분 실패는 해당 섹션만 축소한다.
 * 설계: docs/superpowers/specs/2026-07-10-student-home-gamification-design.md
 */
import { useState, useEffect, useCallback } from 'react';
import { db, collection, query, where, getDocs, getDoc, setDoc, doc } from '../../app/firebase.js';
import { fetchStudentEmotionRecords } from '../../data/emotions-repository.js';
import { fetchStudentRecordTests } from '../../data/student-records-repository.js';
import { queryTestResults } from '../../data/test-results-repository.js';
import { fetchStudentEmotionLearningProgress } from '../../data/emotion-learning-progress-repository.js';
import { bestCompletedLevel } from '../../data/emotion-learning-progress.js';
import { fetchStudentWordProgress } from '../../data/emotion-word-progress-repository.js';
import { MAX_LEVEL, emotionsAtLevel, nextLevelEmotions } from '../../data/emotion-catalog.js';
import { fetchClassEmotionInfo, fetchClassStudentHomeConfig } from '../../data/class-settings-repository.js';
import { EMOTION_CURRICULUM_MODES } from '../../data/class-settings.js';
import { STUDENT_HOME_MODULE_IDS, STUDENT_HOME_QUEST_IDS, materializeStudentHomeItems } from '../../data/student-home-config.js';
import { fetchClassMissions } from '../../data/class-missions-repository.js';
import { computeStudentXp, computeLevelInfo } from '../../data/student-xp.js';
import { fetchStudentDailyActivities, studentActivityActorId } from '../../data/student-daily-activity-repository.js';
import { buildDailyQuests, buildTeacherMissionItems } from '../../data/daily-quests.js';
import { computeConsecutiveWeekdayStreak } from '../../data/emotion-history-stats.js';
import { hasCompleteStudentHomeIdentity, normalizeStudentHomeIdentity } from './student-home-identity.js';

const fsDeps = { db, collection, query, where, getDocs, getDoc, setDoc, doc };

export function todayYmdLocal(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

async function settle(promise, fallback, label) {
  try {
    return await promise;
  } catch (err) {
    console.warn(`학생 홈 데이터 부분 실패(${label}):`, err);
    return fallback;
  }
}

function fetchKfdTests(user) {
  return queryTestResults('kfd', [
    ['studentInfo.school', '==', user.school],
    ['studentInfo.grade', '==', user.grade],
    ['studentInfo.class', '==', user.class],
    ['studentInfo.number', '==', user.number],
  ], fsDeps);
}

async function fetchBadges(user) {
  const ref = collection(db, 'student_badges');
  const q = query(
    ref,
    where('school', '==', user.school),
    where('grade', '==', user.grade),
    where('class', '==', user.class),
    where('studentNumber', '==', user.number),
  );
  const snap = await getDocs(q);
  const docs = snap?.docs || [];
  if (!docs.length) return [];
  return docs[0].data().badges || [];
}

function counselingYmd(value) {
  if (value && typeof value.toDate === 'function') return todayYmdLocal(value.toDate());
  if (typeof value === 'string') return value.substring(0, 10);
  return '';
}

// classic getScheduledCounselingForStudent(emotion-module-classic.js)의 단순화판:
// school+status만 서버 쿼리, 학년/반/번호는 String 비교 메모리 필터(타입 혼재 흡수).
async function fetchNextCounseling(user, todayYmd) {
  const ref = collection(db, 'counselingRecords');
  const q = query(ref, where('school', '==', user.school), where('status', '==', 'scheduled'));
  const snap = await getDocs(q);
  const mine = [];
  for (const docSnap of snap?.docs || []) {
    const record = docSnap.data();
    const sameStudent = String(record.grade) === String(user.grade)
      && String(record.class) === String(user.class)
      && String(record.studentNumber) === String(user.number);
    if (!sameStudent) continue;
    const ymd = counselingYmd(record.date);
    if (ymd && ymd >= todayYmd) mine.push({ id: docSnap.id, ...record, ymd });
  }
  mine.sort((a, b) => a.ymd.localeCompare(b.ymd) || String(a.time || '').localeCompare(String(b.time || '')));
  return mine[0] || null;
}

async function fetchClassWorryPosts(user) {
  const ref = collection(db, 'worryPosts');
  const q = query(
    ref,
    where('school', '==', user.school),
    where('grade', '==', String(user.grade)),
    where('class', '==', String(user.class)),
  );
  const snap = await getDocs(q);
  return (snap?.docs || []).map((item) => ({ ...item.data(), id: item.id }));
}

export function useStudentHomeData(userInfo) {
  const [state, setState] = useState({ loading: true, error: '', data: null });

  const fetchData = useCallback(async () => {
    if (!userInfo) return;

    const identity = normalizeStudentHomeIdentity(userInfo);
    if (!hasCompleteStudentHomeIdentity(identity)) {
      setState({ loading: false, error: '', data: null });
      return;
    }

    setState((s) => ({ ...s, loading: true, error: '' }));

    try {
      const todayYmd = todayYmdLocal();

      const activityStudent = { ...identity, id: userInfo.id };
      const [emotions, baseTests, kfd, learningProgress, learnedWords, badges, classLevel, homeConfig, missions, counseling, worryPosts, dailyActivities] = await Promise.all([
        settle(fetchStudentEmotionRecords(identity, fsDeps), [], 'emotions'),
        settle(fetchStudentRecordTests({ ...userInfo, ...identity }, fsDeps), {}, 'tests'),
        settle(fetchKfdTests(identity), [], 'kfd'),
        settle(fetchStudentEmotionLearningProgress(identity, fsDeps), [], 'learning'),
        settle(fetchStudentWordProgress(identity, fsDeps), {}, 'words'),
        settle(fetchBadges(identity), [], 'badges'),
        settle(fetchClassEmotionInfo(identity, fsDeps), null, 'classLevel'),
        settle(
          fetchClassStudentHomeConfig(identity, fsDeps, STUDENT_HOME_MODULE_IDS, STUDENT_HOME_QUEST_IDS),
          { links: [], items: [], quests: null },
          'studentHomeConfig',
        ),
        settle(fetchClassMissions(identity, fsDeps), [], 'missions'),
        settle(fetchNextCounseling(identity, todayYmdLocal()), null, 'counseling'),
        settle(fetchClassWorryPosts(identity), [], 'worryPosts'),
        settle(fetchStudentDailyActivities(activityStudent, fsDeps), [], 'dailyActivities'),
      ]);

      // 그림 없는 빈 검사 문서(오류/중복 저장 잔재)는 XP·미션 판정에서 제외.
      const tests = {
        ...baseTests,
        pitr: (baseTests.pitr || []).filter((t) => t && (t.drawing?.pitr || t.drawings?.pitr)),
        kfd: kfd.filter((t) => t && t.drawing),
      };
      const xp = computeStudentXp({
        emotions,
        tests,
        learningProgress,
        badges,
        learnedWords,
        worryPosts,
        dailyActivities,
        studentId: studentActivityActorId(activityStudent),
      });
      const levelInfo = computeLevelInfo(xp.totalXp);
      const streak = computeConsecutiveWeekdayStreak(emotions);

      // 효과 레벨: 학급 레벨과 "학생이 통과한 레벨+1" 중 큰 값(통과=그 다음 레벨 단어 전부 학습).
      const best = bestCompletedLevel(learningProgress);
      const baseLevel = parseInt(classLevel?.level, 10);
      const curriculumMode = classLevel?.curriculumMode || EMOTION_CURRICULUM_MODES.LEGACY;
      const guided = curriculumMode === EMOTION_CURRICULUM_MODES.PREPARING
        || curriculumMode === EMOTION_CURRICULUM_MODES.ACTIVE;
      const effectiveLevel = Number.isFinite(baseLevel)
        ? Math.min(MAX_LEVEL, Math.max(baseLevel, best ? best.level + (guided ? 0 : 1) : 1))
        : null;
      // 순차 학습: 통과한 다음 단계만, 그리고 교사가 연 단계를 넘지 않는다(EmotionLearning.jsx와 동일 규칙).
      const passedLevel = best ? best.level : 0;
      const openLevel = Number.isFinite(baseLevel) ? baseLevel : 1;
      // 학급이 시작한 단계 아래는 배울 대상이 아니다(교사가 4단계부터 시작하면 1~3단계 생략).
      const startLevel = Math.max(1, parseInt(classLevel?.startLevel, 10) || 1);
      const nextToLearn = Math.max(passedLevel + 1, startLevel);
      const hasMoreToLearn = nextToLearn <= openLevel;
      const targetLevel = guided ? Math.min(nextToLearn, openLevel) : effectiveLevel;
      // 준비 학습을 마친 학생은 교사를 기다리지 않고 스스로 잠금이 풀린다(2026-07-27 요청).
      // 그래서 '선생님 기다리는 중' 상태는 더 이상 생기지 않고, 다음 단계 단어를 이어서 배운다.
      const preparingLocked = curriculumMode === EMOTION_CURRICULUM_MODES.PREPARING && !best;
      const wordPool = guided
        ? (hasMoreToLearn ? emotionsAtLevel(targetLevel) : [])
        : effectiveLevel ? nextLevelEmotions(effectiveLevel) : [];
      const remainingWordCount = wordPool.filter((e) => !(e.name in learnedWords)).length;

      const dailyQuests = buildDailyQuests({
        emotions,
        todayYmd,
        classLevel: targetLevel,
        learnedWords,
        remainingWordCount,
        emotionLocked: preparingLocked,
        questIds: homeConfig?.quests ?? null,
      });
      const missionItems = buildTeacherMissionItems({ missions, tests, emotions, todayYmd });
      const homeItems = materializeStudentHomeItems(homeConfig);
      const todayEmotion = emotions.find((e) => e.date === todayYmd) || null;
      const worryVisitedToday = dailyActivities.some((record) => (
        record?.activity === 'worryVisit' && record?.date === todayYmd
      ));

      const testCount = ['sct', 'htp', 'pitr', 'kfd', 'personality', 'relationship']
        .reduce((sum, key) => sum + (Array.isArray(tests[key]) ? tests[key].length : 0), 0);

      setState({
        loading: false,
        error: '',
        data: {
          todayYmd,
          xp,
          levelInfo,
          streak,
          dailyQuests,
          missionItems,
          homeItems,
          todayEmotion,
          worryVisitedToday,
          counseling,
          stats: {
            emotionDays: emotions.length,
            testCount,
            badgeCount: Array.isArray(badges) ? badges.length : 0,
          },
        },
      });
    } catch (err) {
      console.error('useStudentHomeData 오류:', err);
      setState((s) => ({ ...s, loading: false, error: err.message || '데이터 로드 실패' }));
    }
  }, [userInfo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { ...state, refetch: fetchData };
}
