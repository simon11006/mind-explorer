import { useState, useEffect, useCallback } from 'react';
import { fetchSystemStats } from '../../data/system-stats-repository.js';

export function useSystemStatsData() {
  const [state, setState] = useState({ loading: true, stats: null, error: null });

  const refetch = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const stats = await fetchSystemStats();
      setState({ loading: false, stats, error: null });
    } catch (err) {
      console.error('useSystemStatsData 오류:', err);
      setState({ loading: false, stats: null, error: err.message || '통계 로드 실패' });
    }
  }, []);

  useEffect(() => { refetch(); }, [refetch]);

  return { ...state, refetch };
}
