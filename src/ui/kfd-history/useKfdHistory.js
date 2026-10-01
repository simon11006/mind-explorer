import { useState, useEffect, useCallback } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { fetchKfdTestHistory } from '../../data/kfd-repository.js';

const fsDeps = { db, collection, query, where, getDocs };

/*
 * 학생 검사 기록(#test-history) 섹션은 student-dashboard-classic.js의
 * loadTestHistory()가 SCT/HTP/성격돋보기/교우관계지도 4종을 하드코딩된 타입별
 * Firestore 조회·HTML 생성으로 채운다(클래식 파일 소유, 코드 추가 금지 — ROADMAP §3).
 * KFD는 그 하드코딩을 건드리지 않고, 이 훅이 스스로 최신 KFD 검사를 조회해
 * TestHistorySkeleton 안에 독립적으로 렌더되는 별도 섹션(KfdHistoryCard)에 공급한다.
 */
export function useKfdHistory(userInfo) {
  const [state, setState] = useState({ loading: true, test: null, tests: [], count: 0 });

  const fetchData = useCallback(async () => {
    if (!userInfo) {
      setState({ loading: false, test: null, tests: [], count: 0 });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    try {
      const { test, tests, count } = await fetchKfdTestHistory(userInfo, fsDeps);
      setState({ loading: false, test, tests: tests || (test ? [test] : []), count });
    } catch (err) {
      console.error('KFD 검사 기록 조회 오류:', err);
      setState({ loading: false, test: null, tests: [], count: 0 });
    }
  }, [userInfo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return state;
}
