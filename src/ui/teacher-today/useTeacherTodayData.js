import { useState, useEffect, useCallback, useRef } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { queryStudents } from '../../data/students-repository.js';
import { fetchClassEmotionRecordsByDate } from '../../data/emotions-repository.js';
import {
  fetchPendingCounselingRequests,
  fetchUnansweredWorryPosts,
  fetchScheduledCounselingForDate,
  fetchTodayAIChatSessions,
} from '../../data/teacher-today-repository.js';
import { computeTeacherTodayStats } from './today-summary.js';
import { getEmotionCategory } from '../../app/legacy-utils-classic.js';
import { checkSessionEmergency, getEmergencyAnalysis } from '../../data/ai-chat-safety.js';
import { toKSTDateKey } from './date-keys.js';

const fsDeps = { db, collection, query, where, getDocs };

function buildStudentConditions(school, grade, classNum) {
  if (school && grade && classNum) {
    return [
      ['school', '==', school],
      ['grade', '==', parseInt(grade)],
      ['class', '==', parseInt(classNum)],
    ];
  }
  if (school && grade) {
    return [['school', '==', school], ['grade', '==', parseInt(grade)]];
  }
  if (school) return [['school', '==', school]];
  return [];
}

async function fetchStudentsForTodayScope(school, grade, classNum) {
  const students = await queryStudents(buildStudentConditions(school, grade, classNum), fsDeps);
  if (students.length || !school || !grade || !classNum) return students;

  return queryStudents([
    ['school', '==', school],
    ['grade', '==', String(grade)],
    ['class', '==', String(classNum)],
  ], fsDeps);
}

// 상담 신청이 한국 날짜로 며칠에 들어왔는지. 시각이 붙은 값을 toISOString()/split('T')로
// 자르면 UTC 날짜가 되어, 한국 새벽 0~9시 신청이 전날로 분류됐다(2026-09-30 수정).
function dateKeyOf(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return toKSTDateKey(value);
}

function getRequestDateStr(req) {
  return dateKeyOf(req.requestDate) || dateKeyOf(req.date) || dateKeyOf(req.createdAt);
}

function getEmotionCategoryLocal(emotion) {
  return getEmotionCategory(emotion);
}

function checkSessionEmergencyLocal(session) {
  return checkSessionEmergency(session);
}

function getEmergencyAnalysisLocal(session) {
  return getEmergencyAnalysis(session);
}

function computeAlerts(todayEmotions, aiChatSessions) {
  const alerts = [];

  todayEmotions.forEach(emotion => {
    if (
      getEmotionCategoryLocal(emotion.emotion) === 'negative' &&
      (emotion.intensity === 5 || parseInt(emotion.intensity) === 5)
    ) {
      alerts.push({
        type: 'emotion',
        level: 'high',
        studentName: emotion.studentName,
        studentNumber: emotion.studentNumber,
        message: `${emotion.emotion} (강도: ${emotion.intensity})를 기록했습니다.`,
        reason: emotion.reason || '',
        action: 'counseling',
      });
    }
  });

  aiChatSessions.forEach(session => {
    if (checkSessionEmergencyLocal(session)) {
      const exists = alerts.some(
        a => a.studentNumber === session.studentNumber || a.studentName === session.studentName
      );
      if (!exists) {
        const analysis = getEmergencyAnalysisLocal(session);
        const reason = analysis.hasKeywords
          ? `위험 키워드: ${analysis.foundKeywords.join(', ')}`
          : analysis.aiSeverity
          ? 'AI가 심각한 상황으로 판단'
          : 'AI 대화에서 위험 신호 감지';
        alerts.push({
          type: 'ai_emergency',
          level: 'high',
          studentName: session.studentName,
          studentNumber: session.studentNumber || session.studentId?.split('_')[3],
          message: 'AI 돌봄이와의 대화에서 긴급 상황이 감지되었습니다.',
          reason,
          action: 'counseling',
        });
      }
    }
  });

  return alerts.sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return (order[a.level] ?? 2) - (order[b.level] ?? 2);
  });
}

const INITIAL_DATA = {
  loading: true,
  hasLoaded: false,
  error: null,
  students: [],
  todayEmotions: [],
  counselingRequests: [],
  worryPosts: [],
  aiChatSessions: [],
  scheduledCounseling: [],
  stats: {},
  alerts: [],
};

export function useTeacherTodayData(teacherInfo, selectedDate) {
  const [data, setData] = useState(INITIAL_DATA);
  // 날짜를 빠르게 넘기면 요청이 겹친다. 늦게 도착한 옛 날짜 응답이 새 날짜 화면을
  // 덮어쓰지 않도록 가장 마지막 요청의 응답만 반영한다.
  const latestRequest = useRef(0);

  const fetchAll = useCallback(async () => {
    if (!teacherInfo) return;
    const requestId = ++latestRequest.current;

    const { school, grade, class: classNum } = teacherInfo;
    setData(d => ({ ...d, loading: true, error: null }));

    try {
      const scope = { school, grade, class: classNum };
      const [
        students,
        todayEmotions,
        allCounselingRequests,
        worryPosts,
        aiChatSessions,
        scheduledCounseling,
      ] = await Promise.all([
        fetchStudentsForTodayScope(school, grade, classNum),
        fetchClassEmotionRecordsByDate({ date: selectedDate, ...scope }, fsDeps),
        fetchPendingCounselingRequests(scope, fsDeps),
        fetchUnansweredWorryPosts(scope, fsDeps),
        fetchTodayAIChatSessions({ date: selectedDate, ...scope }, fsDeps),
        fetchScheduledCounselingForDate({ date: selectedDate, ...scope }, fsDeps),
      ]);

      const counselingRequests = allCounselingRequests.filter(r => getRequestDateStr(r) === selectedDate);

      const rawStats = computeTeacherTodayStats(students, todayEmotions, {
        getEmotionCategory: getEmotionCategoryLocal,
      });

      const emotionNegNums = new Set(
        todayEmotions
          .filter(e => getEmotionCategoryLocal(e.emotion) === 'negative' && Number(e.intensity) === 5)
          .map(e => e.studentNumber)
      );
      const aiEmergencyCount = aiChatSessions.filter(s => {
        if (!checkSessionEmergencyLocal(s)) return false;
        const num = s.studentNumber || s.studentId?.split('_')[3];
        return !emotionNegNums.has(num);
      }).length;

      const stats = {
        ...rawStats,
        attentionNeeded: (rawStats.attentionNeeded || 0) + aiEmergencyCount,
        pendingActions: (rawStats.notParticipated || []).length,
      };

      const alerts = computeAlerts(todayEmotions, aiChatSessions);

      if (requestId !== latestRequest.current) return;
      setData({
        loading: false,
        hasLoaded: true,
        error: null,
        students,
        todayEmotions,
        counselingRequests,
        worryPosts,
        aiChatSessions,
        scheduledCounseling,
        stats,
        alerts,
      });
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      console.error('useTeacherTodayData 오류:', err);
      setData(d => ({ ...d, loading: false, error: err.message || '데이터 로드 실패' }));
    }
  }, [teacherInfo, selectedDate]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { ...data, refetch: fetchAll };
}
