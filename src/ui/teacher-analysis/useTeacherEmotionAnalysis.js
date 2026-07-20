import { useCallback, useEffect, useMemo, useState } from 'react';
import { db, collection, query, where, orderBy, getDocs } from '../../app/firebase.js';
import { queryEmotions } from '../../data/emotions-repository.js';
import { queryStudents } from '../../data/students-repository.js';
import { analyzeEmotionRecords, buildCompleteEmotionDateRange, buildEmotionDateRange } from '../../data/emotion-analysis-v2.js';

const fsDeps = { db, collection, query, where, orderBy, getDocs };

function sameClass(value, expected) {
  return String(value ?? '') === String(expected ?? '');
}

export function resolveTeacherAnalysisScope(explicitScope) {
  if (explicitScope) return explicitScope;
  const dashboard = window.TeacherDashboard || {};
  const teacher = dashboard.teacherInfo || window.AppState?.currentUser || {};
  const filters = dashboard.isAdminMode ? (dashboard.filters || {}) : {};
  return {
    school: filters.school || teacher.school || '',
    grade: filters.grade || teacher.grade || '',
    class: filters.class || teacher.class || '',
    needsFilter: Boolean(dashboard.isAdminMode && (!filters.school || !filters.grade || !filters.class)),
  };
}

async function fetchEmotionSource(scope, range) {
  const conditions = [['school', '==', scope.school]];
  if (range) {
    conditions.push(['date', '>=', range.startYMD], ['date', '<=', range.endYMD]);
  }
  let emotions;
  try {
    emotions = await queryEmotions(conditions, fsDeps, ['date', 'asc']);
  } catch (error) {
    console.warn('날짜 복합 조회를 사용할 수 없어 학교 기록을 필터링합니다.', error);
    emotions = await queryEmotions([['school', '==', scope.school]], fsDeps);
  }
  const students = await queryStudents([['school', '==', scope.school]], fsDeps);
  return {
    records: emotions.filter((record) => sameClass(record.grade, scope.grade) && sameClass(record.class, scope.class)),
    students: students.filter((student) => sameClass(student.grade, scope.grade) && sameClass(student.class, scope.class)),
  };
}

export function useTeacherEmotionAnalysis({ scope: explicitScope, periodWeeks = 8, source }) {
  const scope = useMemo(() => resolveTeacherAnalysisScope(explicitScope), [explicitScope]);
  const [state, setState] = useState({ status: source ? 'ready' : 'loading', analysis: null, error: null });

  const load = useCallback(async () => {
    if (scope.needsFilter || !scope.school || !scope.grade || !scope.class) {
      setState({ status: 'needs-filter', analysis: null, error: null });
      return;
    }
    const isCompleteRange = periodWeeks === 'all';
    const range = isCompleteRange ? null : buildEmotionDateRange(periodWeeks);
    const fetchRange = isCompleteRange ? null : buildEmotionDateRange(Math.max(6, periodWeeks));
    setState((current) => ({ ...current, status: 'loading', error: null }));
    try {
      const nextSource = source || await fetchEmotionSource(scope, fetchRange);
      const analysisRange = range || buildCompleteEmotionDateRange(nextSource.records || []);
      const analysis = analyzeEmotionRecords(nextSource.records || [], nextSource.students || [], { ...analysisRange, periodWeeks });
      setState({ status: 'ready', analysis, error: null });
    } catch (error) {
      console.error('감정 분석 자료를 불러오지 못했습니다.', error);
      setState({ status: 'error', analysis: null, error });
    }
  }, [periodWeeks, scope, source]);

  useEffect(() => { load(); }, [load]);
  return { ...state, scope, reload: load };
}
