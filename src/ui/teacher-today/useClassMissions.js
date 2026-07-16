/*
 * 교사 '우리 반 미션' 훅 — classMissions 컬렉션 CRUD.
 * 설계: docs/superpowers/specs/2026-07-10-student-home-gamification-design.md
 */
import { useState, useEffect, useCallback } from 'react';
import { db, collection, query, where, getDocs, addDoc, doc, deleteDoc } from '../../app/firebase.js';
import { fetchClassMissions, createClassMission, deleteClassMission } from '../../data/class-missions-repository.js';

const fsDeps = { db, collection, query, where, getDocs, addDoc, doc, deleteDoc };

export function useClassMissions(classInfo) {
  const school = classInfo?.school || '';
  const grade = classInfo?.grade ?? '';
  const cls = classInfo?.class ?? '';
  const enabled = Boolean(school && grade !== '' && cls !== '');

  const [state, setState] = useState({ loading: enabled, error: '', missions: [] });

  const refetch = useCallback(async () => {
    if (!enabled) {
      setState({ loading: false, error: '', missions: [] });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const missions = await fetchClassMissions({ school, grade, class: cls }, fsDeps);
      setState({ loading: false, error: '', missions });
    } catch (err) {
      console.error('useClassMissions 조회 오류:', err);
      setState({ loading: false, error: err.message || '미션 조회 실패', missions: [] });
    }
  }, [enabled, school, grade, cls]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const create = useCallback(async ({ type, testId, title, url, message, dueDate }) => {
    await createClassMission({ school, grade, class: cls, type, testId, title, url, message, dueDate }, fsDeps);
    await refetch();
  }, [school, grade, cls, refetch]);

  const remove = useCallback(async (missionId) => {
    await deleteClassMission(missionId, fsDeps);
    await refetch();
  }, [refetch]);

  return { ...state, enabled, refetch, create, remove };
}
