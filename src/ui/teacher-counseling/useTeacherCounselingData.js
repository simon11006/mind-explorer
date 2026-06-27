import { useState, useEffect, useCallback } from 'react';
import { db, collection, query, where, getDocs, orderBy } from '../../app/firebase.js';
import { queryCounselingRequests } from '../../data/counseling-requests-repository.js';
import { queryCounselingRecords } from '../../data/counseling-records-repository.js';

const fsDeps = { db, collection, query, where, getDocs, orderBy };

const ZERO_STATS = { newRequestsCount: 0, todayScheduleCount: 0, monthlyCount: 0 };

function getTodayStr() {
  const d = new Date();
  return (
    d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

function computeStats(requests, records) {
  const today = getTodayStr();
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  return {
    newRequestsCount: requests.filter(r => r.status === 'requested').length,
    todayScheduleCount: records.filter(r => r.date === today && r.status === 'scheduled').length,
    monthlyCount: records.filter(r => {
      const d = new Date(r.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).length,
  };
}

export function useTeacherCounselingData(teacherInfo) {
  const [state, setState] = useState({ loading: true, error: null, ...ZERO_STATS });

  const fetchData = useCallback(async () => {
    if (!teacherInfo) return;
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const school = teacherInfo.school || '';
      const grade = teacherInfo.grade || '';
      const classNum = teacherInfo.class || '';
      const conditions = [];
      if (school) conditions.push(['school', '==', school]);
      if (grade) conditions.push(['grade', '==', grade]);
      if (classNum) conditions.push(['class', '==', classNum]);

      const [requests, records] = await Promise.all([
        queryCounselingRequests(conditions, fsDeps, ['date', 'desc']),
        queryCounselingRecords(conditions, fsDeps),
      ]);

      setState({ loading: false, error: null, ...computeStats(requests, records) });
    } catch (err) {
      setState(s => ({ ...s, loading: false, error: err.message || '통계 로드 실패' }));
    }
  }, [teacherInfo]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return { ...state, refetch: fetchData };
}
