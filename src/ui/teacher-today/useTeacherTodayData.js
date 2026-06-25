import { useState, useEffect, useCallback } from 'react';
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

const fsDeps = { db, collection, query, where, getDocs };

function getPast20Weekdays(targetDate) {
  const dates = [];
  const base = new Date(targetDate + 'T00:00:00');
  let back = 0;
  while (dates.length < 20 && back <= 50) {
    const d = new Date(base);
    d.setDate(base.getDate() - back);
    const dow = d.getDay();
    if (dow >= 1 && dow <= 5) {
      dates.unshift(
        d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0')
      );
    }
    back++;
  }
  return dates;
}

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

function getRequestDateStr(req) {
  if (req.requestDate) return req.requestDate.split('T')[0];
  if (req.date) {
    if (typeof req.date === 'string') return req.date.split('T')[0];
    if (req.date.toDate) return req.date.toDate().toISOString().split('T')[0];
  }
  if (req.createdAt) {
    if (typeof req.createdAt === 'string') return req.createdAt.split('T')[0];
    if (req.createdAt.toDate) return req.createdAt.toDate().toISOString().split('T')[0];
  }
  return '';
}

function getEmotionCategoryLocal(emotion) {
  return typeof window !== 'undefined' && typeof window.getEmotionCategory === 'function'
    ? window.getEmotionCategory(emotion)
    : 'neutral';
}

function checkSessionEmergencyLocal(session) {
  return typeof window !== 'undefined' && typeof window.checkSessionEmergency === 'function'
    ? window.checkSessionEmergency(session)
    : false;
}

function getEmergencyAnalysisLocal(session) {
  return typeof window !== 'undefined' && typeof window.getEmergencyAnalysis === 'function'
    ? window.getEmergencyAnalysis(session)
    : { hasKeywords: false, foundKeywords: [], aiSeverity: false };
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
  error: null,
  students: [],
  todayEmotions: [],
  weekEmotions: [],
  counselingRequests: [],
  worryPosts: [],
  aiChatSessions: [],
  scheduledCounseling: [],
  stats: {},
  alerts: [],
};

export function useTeacherTodayData(teacherInfo, selectedDate) {
  const [data, setData] = useState(INITIAL_DATA);

  const fetchAll = useCallback(async () => {
    if (!teacherInfo) return;

    const { school, grade, class: classNum } = teacherInfo;
    setData(d => ({ ...d, loading: true, error: null }));

    try {
      const scope = { school, grade, class: classNum };
      const weekDates = getPast20Weekdays(selectedDate);

      const [
        students,
        todayEmotions,
        weekEmotionArrays,
        allCounselingRequests,
        worryPosts,
        aiChatSessions,
        scheduledCounseling,
      ] = await Promise.all([
        queryStudents(buildStudentConditions(school, grade, classNum), fsDeps),
        fetchClassEmotionRecordsByDate({ date: selectedDate, ...scope }, fsDeps),
        Promise.all(weekDates.map(date => fetchClassEmotionRecordsByDate({ date, ...scope }, fsDeps))),
        fetchPendingCounselingRequests(scope, fsDeps),
        fetchUnansweredWorryPosts(scope, fsDeps),
        fetchTodayAIChatSessions({ date: selectedDate, ...scope }, fsDeps),
        fetchScheduledCounselingForDate({ date: selectedDate, ...scope }, fsDeps),
      ]);

      const weekEmotions = weekDates.map((date, i) => ({ date, emotions: weekEmotionArrays[i] }));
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

      setData({
        loading: false,
        error: null,
        students,
        todayEmotions,
        weekEmotions,
        counselingRequests,
        worryPosts,
        aiChatSessions,
        scheduledCounseling,
        stats,
        alerts,
      });
    } catch (err) {
      console.error('useTeacherTodayData 오류:', err);
      setData(d => ({ ...d, loading: false, error: err.message || '데이터 로드 실패' }));
    }
  }, [teacherInfo, selectedDate]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { ...data, refetch: fetchAll };
}
