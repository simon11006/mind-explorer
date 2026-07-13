/*
 * 교사 관계망 분석 훅 — 학급 로스터 + relationshipResults를 읽어
 * 선택한 두 달의 관계망 모델과 변화를 계산한다(읽기 전용).
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { availableMonths, buildNetworkModel, diffPairs } from '../../data/relationship-network.js';

const fsDeps = { db, collection, query, where, getDocs };

function docsFrom(snapshot) {
  const out = [];
  snapshot?.forEach?.((docSnap) => out.push({ id: docSnap.id, ...docSnap.data() }));
  return out;
}

async function fetchRoster({ school, grade, class: cls }) {
  const q = fsDeps.query(
    fsDeps.collection(fsDeps.db, 'students'),
    fsDeps.where('school', '==', school),
    fsDeps.where('grade', '==', String(grade)),
    fsDeps.where('class', '==', String(cls)),
  );
  return docsFrom(await fsDeps.getDocs(q));
}

async function fetchResults({ school, grade, class: cls }) {
  const q = fsDeps.query(
    fsDeps.collection(fsDeps.db, 'relationshipResults'),
    fsDeps.where('school', '==', school),
    fsDeps.where('grade', '==', String(grade)),
    fsDeps.where('class', '==', String(cls)),
  );
  return docsFrom(await fsDeps.getDocs(q));
}

export function useRelationshipNetwork(classInfo, selectedMonth, selectedComparisonMonth) {
  const school = classInfo?.school || '';
  const grade = classInfo?.grade ?? '';
  const cls = classInfo?.class ?? '';
  const enabled = Boolean(school && grade !== '' && cls !== '');

  const [state, setState] = useState({ loading: enabled, error: '', students: [], results: [] });

  const refetch = useCallback(async () => {
    if (!enabled) {
      setState({ loading: false, error: '', students: [], results: [] });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const [students, results] = await Promise.all([
        fetchRoster({ school, grade, class: cls }),
        fetchResults({ school, grade, class: cls }),
      ]);
      setState({ loading: false, error: '', students, results });
    } catch (err) {
      console.error('관계망 데이터 조회 오류:', err);
      setState({ loading: false, error: err.message || '관계망 데이터를 불러오지 못했습니다.', students: [], results: [] });
    }
  }, [enabled, school, grade, cls]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return useMemo(() => {
    const months = availableMonths(state.results);
    const month = selectedMonth && months.includes(selectedMonth) ? selectedMonth : months[0] || null;
    if (!month) {
      return { ...state, enabled, months, month: null, comparisonMonth: null, model: null, comparisonModel: null, diff: null, refetch };
    }
    const comparisonMonth = selectedComparisonMonth
      && selectedComparisonMonth !== month
      && months.includes(selectedComparisonMonth)
      ? selectedComparisonMonth
      : null;
    const model = buildNetworkModel({ students: state.students, results: state.results, month });
    const comparisonModel = comparisonMonth
      ? buildNetworkModel({ students: state.students, results: state.results, month: comparisonMonth })
      : null;
    const diff = diffPairs(model.pairs, comparisonModel ? comparisonModel.pairs : null);
    return { ...state, enabled, months, month, comparisonMonth, model, comparisonModel, diff, refetch };
  }, [state, enabled, selectedMonth, selectedComparisonMonth, refetch]);
}
