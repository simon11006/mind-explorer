import { useState, useEffect, useCallback } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { queryTestResults } from '../../data/test-results-repository.js';
import { computeWorryStats } from '../../data/worry-stats.js';

const fsDeps = { db, collection, query, where, getDocs };

const ZERO_STATS = { total: 0, unanswered: 0, solved: 0, comments: 0 };

export function useTeacherWorryBoardData(teacherInfo) {
  const [state, setState] = useState({ loading: true, error: null, stats: ZERO_STATS });

  const fetchData = useCallback(async () => {
    if (!teacherInfo) return;
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const conditions = [];
      if (teacherInfo.school) conditions.push(['school', '==', teacherInfo.school]);
      if (teacherInfo.grade) conditions.push(['grade', '==', String(teacherInfo.grade)]);
      if (teacherInfo.class) conditions.push(['class', '==', String(teacherInfo.class)]);

      const posts = await queryTestResults('worry', conditions, fsDeps);
      setState({ loading: false, error: null, stats: computeWorryStats(posts) });
    } catch (err) {
      setState(s => ({ ...s, loading: false, error: err.message || '통계 로드 실패' }));
    }
  }, [teacherInfo]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return { ...state, refetch: fetchData };
}
