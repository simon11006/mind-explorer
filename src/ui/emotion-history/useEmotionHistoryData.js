import { useState, useEffect, useCallback } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { fetchStudentEmotionRecords } from '../../data/emotions-repository.js';
import { filterEmotionsByDateRanges } from '../../data/emotion-history-filter.js';

const fsDeps = { db, collection, query, where, getDocs };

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

      const now = new Date();
      const viewDate =
        (typeof window !== 'undefined' && window.calendarState && window.calendarState.viewDate)
          ? window.calendarState.viewDate
          : now;

      setState({
        loading: false,
        error: null,
        data: filterEmotionsByDateRanges(records, now, viewDate),
      });
    } catch (err) {
      console.error('useEmotionHistoryData 오류:', err);
      setState(s => ({ ...s, loading: false, error: err.message || '감정 데이터 로드 실패' }));
    }
  }, [userInfo]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return { ...state, refetch: fetchData };
}
