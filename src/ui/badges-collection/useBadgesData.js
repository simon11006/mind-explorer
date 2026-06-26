import { useState, useEffect, useCallback } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { computeBadgesViewModel } from './badges-view-model.js';

const fsDeps = { db, collection, query, where, getDocs };

export function useBadgesData(userInfo) {
  const [state, setState] = useState({ loading: true, error: null, viewModel: null });

  const fetchData = useCallback(async () => {
    if (!userInfo) return;
    setState(s => ({ ...s, loading: true, error: null }));

    try {
      const { school, grade, class: cls, number } = userInfo;
      const badgesRef = collection(fsDeps.db, 'student_badges');
      const badgeQuery = query(
        badgesRef,
        where('school', '==', school),
        where('grade', '==', grade),
        where('class', '==', cls),
        where('studentNumber', '==', number),
      );
      const snapshot = await getDocs(badgeQuery);

      let userBadges = [];
      if (!snapshot.empty) {
        const data = snapshot.docs[0].data();
        userBadges = data.badges || [];
      }

      const viewModel = computeBadgesViewModel({
        userBadges,
        t: typeof window !== 'undefined' ? window.t : null,
      });

      setState({ loading: false, error: null, viewModel });
    } catch (err) {
      console.error('useBadgesData 오류:', err);
      setState(s => ({ ...s, loading: false, error: err.message || '배지 데이터 로드 실패' }));
    }
  }, [userInfo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { ...state, refetch: fetchData };
}
