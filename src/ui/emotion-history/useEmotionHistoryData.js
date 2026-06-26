import { useState, useEffect, useCallback } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { fetchStudentEmotionRecords } from '../../data/emotions-repository.js';

const fsDeps = { db, collection, query, where, getDocs };

function computeEmotionDateRanges(records) {
  const now = new Date();
  const sixMonthsAgo = new Date(now);
  sixMonthsAgo.setMonth(now.getMonth() - 6);

  const viewDate =
    (typeof window !== 'undefined' && window.calendarState && window.calendarState.viewDate)
      ? window.calendarState.viewDate
      : now;
  const startOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const endOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0);

  const oneMonthAgo = new Date(now);
  oneMonthAgo.setMonth(now.getMonth() - 1);

  const allEmotions = records.filter(r => new Date(r.date) >= sixMonthsAgo);
  const currentMonthEmotions = allEmotions.filter(r => {
    const d = new Date(r.date);
    return d >= startOfMonth && d <= endOfMonth;
  });
  const recentMonthEmotions = allEmotions.filter(r => new Date(r.date) >= oneMonthAgo);

  return { allEmotions, currentMonthEmotions, recentMonthEmotions };
}

export function useEmotionHistoryData(userInfo) {
  const [state, setState] = useState({ loading: true, error: null, data: null });

  const fetchData = useCallback(async () => {
    if (!userInfo) return;
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const records = await fetchStudentEmotionRecords({
        school: userInfo.school,
        grade: userInfo.grade,
        class: userInfo.class,
        number: userInfo.number,
      }, fsDeps);
      setState({ loading: false, error: null, data: computeEmotionDateRanges(records) });
    } catch (err) {
      console.error('useEmotionHistoryData 오류:', err);
      setState(s => ({ ...s, loading: false, error: err.message || '감정 데이터 로드 실패' }));
    }
  }, [userInfo]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return { ...state, refetch: fetchData };
}
