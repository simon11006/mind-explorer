import { useState, useEffect, useCallback } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { fetchStudentEmotionRecords } from '../../data/emotions-repository.js';
import { fetchStudentRecordTests } from '../../data/student-records-repository.js';

const fsDeps = { db, collection, query, where, getDocs };

export function useStudentRecordsData(userInfo) {
  const [state, setState] = useState({ loading: true, error: '', data: null });

  const fetchData = useCallback(async () => {
    if (!userInfo) return;
    setState(s => ({ ...s, loading: true, error: '' }));

    try {
      const { school, grade, class: cls, number } = userInfo;
      const studentNumber = userInfo.studentNumber || number;

      const [emotions, tests, learningProgress] = await Promise.all([
        fetchStudentEmotionRecords({ school, grade, class: cls, number: studentNumber }, fsDeps),
        fetchStudentRecordTests(userInfo, fsDeps),
        typeof window !== 'undefined' && typeof window.getStudentEmotionLearningProgress === 'function'
          ? window.getStudentEmotionLearningProgress(school, grade, cls, studentNumber)
          : Promise.resolve([]),
      ]);

      setState({ loading: false, error: '', data: { emotions, learningProgress, tests } });
    } catch (err) {
      console.error('useStudentRecordsData 오류:', err);
      setState(s => ({ ...s, loading: false, error: err.message || '알 수 없는 오류' }));
    }
  }, [userInfo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { ...state, refetch: fetchData };
}
