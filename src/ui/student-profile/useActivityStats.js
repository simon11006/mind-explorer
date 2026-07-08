import { useState, useEffect, useCallback } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { fetchStudentEmotionRecords } from '../../data/emotions-repository.js';
import { fetchStudentRecordTests } from '../../data/student-records-repository.js';

const fsDeps = { db, collection, query, where, getDocs };

const ZERO = { emotionCount: 0, sctCount: 0, htpCount: 0, pitrCount: 0, postCount: 0, personalityCount: 0, friendshipCount: 0 };

export function useActivityStats(userInfo) {
  const [state, setState] = useState({ loading: true, counts: ZERO });

  const fetchData = useCallback(async () => {
    if (!userInfo) return;
    setState(s => ({ ...s, loading: true }));

    try {
      const student = {
        school: userInfo.school,
        grade: userInfo.grade,
        class: userInfo.class,
        studentNumber: userInfo.studentNumber || userInfo.number,
        number: userInfo.studentNumber || userInfo.number,
        id: userInfo.id,
      };

      const [emotions, tests] = await Promise.all([
        fetchStudentEmotionRecords(
          { school: student.school, grade: student.grade, class: student.class, number: student.studentNumber },
          fsDeps
        ),
        fetchStudentRecordTests(student, fsDeps),
      ]);

      setState({
        loading: false,
        counts: {
          emotionCount: emotions.length,
          sctCount: (tests.sct || []).length,
          htpCount: (tests.htp || []).length,
          pitrCount: (tests.pitr || []).length,
          postCount: (tests.worry || []).length,
          personalityCount: (tests.personality || []).length,
          friendshipCount: (tests.relationship || []).length,
        },
      });
    } catch (err) {
      console.error('useActivityStats 오류:', err);
      setState({ loading: false, counts: ZERO });
    }
  }, [userInfo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return state;
}
