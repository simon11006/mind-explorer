import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { db, collection, query, where, orderBy, getDocs } from '../../app/firebase.js';
import { queryTeachers } from '../../data/teacher-settings-repository.js';
import { testCollections } from '../../data/collections.js';
import { firestoreToYMD } from '../../data/dates.js';
import { queryEmotions } from '../../data/emotions-repository.js';
import { queryStudents } from '../../data/students-repository.js';
import { queryTestResults } from '../../data/test-results-repository.js';
import { emotionCategoryOf } from '../../data/emotion-catalog.js';
import {
  getMonthList, getResearchPeriods, formatMonth, getStudentKey, getStudentName, getStudentGrade, getStudentClass,
} from '../../data/growth-trend-stats.js';

const fsDeps = { db, collection, query, where, orderBy, getDocs };

// teacher/t-growth-trend.js(성장 추이 분석)의 데이터 로딩 레이어. 그대로 옮긴 것이다.

function toYMD(value) {
  return firestoreToYMD(value);
}

function classifyEmotion(emotion) {
  return emotionCategoryOf(emotion);
}

function getMonthFromDate(dateStr) {
  if (!dateStr) return '';
  if (dateStr.toDate) return toYMD(dateStr).slice(0, 7);
  return String(dateStr).slice(0, 7);
}

function filterByDateRange(records, startDate, endDate) {
  return records.filter((data) => {
    const raw = data.date || data.createdAt || '';
    if (raw && raw.toDate) {
      const ds = toYMD(raw);
      return ds >= startDate && ds <= endDate;
    }
    return true;
  });
}

async function fetchEmotions(school, startDate, endDate) {
  try {
    return await queryEmotions([
      ['school', '==', school],
      ['date', '>=', startDate],
      ['date', '<=', endDate],
    ], fsDeps, ['date', 'asc']);
  } catch (e) {
    console.error('감정 데이터 로드 오류:', e);
    return [];
  }
}

async function fetchStudents(school) {
  try {
    return await queryStudents([['school', '==', school]], fsDeps);
  } catch (e) {
    console.error('학생 데이터 로드 오류:', e);
    return [];
  }
}

async function queryTestResultsBySchool(type, school) {
  return queryTestResults(type, [['student.school', '==', school]], fsDeps);
}

async function fetchSCTTests(school, startDate, endDate) {
  try {
    const results = await queryTestResultsBySchool('sct', school);
    return filterByDateRange(results, startDate, endDate);
  } catch (e) {
    console.error('SCT 테스트 로드 오류:', e);
    return [];
  }
}

async function fetchHTPTests(school, startDate, endDate) {
  try {
    const results = await queryTestResultsBySchool('htp', school);
    return filterByDateRange(results, startDate, endDate);
  } catch (e) {
    console.error('HTP 테스트 로드 오류:', e);
    return [];
  }
}

async function fetchPersonalityTests(school) {
  try {
    const results = await queryTestResults('personality', [], fsDeps);
    return results.filter((data) => data.school === school || (data.student && data.student.school === school));
  } catch (e) {
    console.error('성격검사 로드 오류:', e);
    return [];
  }
}

async function fetchRelationships(school, startMonth, endMonth) {
  try {
    const results = await queryTestResults('relationship', [['school', '==', school]], fsDeps);
    return results.filter((data) => !data.month || (data.month >= startMonth && data.month <= endMonth));
  } catch (e) {
    console.error('교우관계 로드 오류:', e);
    return [];
  }
}

async function fetchWorries(school, startDate, endDate) {
  try {
    const results = await queryTestResults('worry', [['school', '==', school]], fsDeps);
    return results.filter((data) => {
      let dateStr = '';
      if (data.createdAt && data.createdAt.toDate) {
        dateStr = toYMD(data.createdAt);
      } else if (typeof data.createdAt === 'string') {
        dateStr = data.createdAt;
      } else if (data.date) {
        dateStr = data.date;
      }
      return !dateStr || (dateStr >= startDate && dateStr <= endDate);
    });
  } catch (e) {
    console.error('고민 데이터 로드 오류:', e);
    return [];
  }
}

const fetchersByTestId = {
  emotion: (p) => fetchEmotions(p.school, p.startDate, p.endDate),
  sct: (p) => fetchSCTTests(p.school, p.startDate, p.endDate),
  htp: (p) => fetchHTPTests(p.school, p.startDate, p.endDate),
  worry: (p) => fetchWorries(p.school, p.startDate, p.endDate),
  personality: (p) => fetchPersonalityTests(p.school),
  relationship: (p) => fetchRelationships(p.school, p.startMonth, p.endMonth),
};
const stateKeyByTestId = {
  emotion: 'emotionData', sct: 'sctTests', htp: 'htpTests', worry: 'worryData',
  personality: 'personalityTests', relationship: 'relationshipData',
};

const EMPTY_DATA = {
  studentData: [], emotionData: [], sctTests: [], htpTests: [], worryData: [],
  personalityTests: [], relationshipData: [],
};

// 교사 모드 전용: 로드된 모든 데이터셋을 교사 본인 학급(학년+반)으로 필터링.
// 관리자 모드는 학교 전체를 그대로 유지(미적용).
function applyTeacherClassScope(data, isAdminMode, teacherInfo) {
  if (isAdminMode) return data;
  const tg = parseInt(teacherInfo?.grade);
  const tc = parseInt(teacherInfo?.class);
  if (!tg || !tc) return data;

  const inClass = (rec) => getStudentGrade(rec) === tg && getStudentClass(rec) === tc;
  return {
    studentData: (data.studentData || []).filter(inClass),
    emotionData: (data.emotionData || []).filter(inClass),
    sctTests: (data.sctTests || []).filter(inClass),
    htpTests: (data.htpTests || []).filter(inClass),
    worryData: (data.worryData || []).filter(inClass),
    personalityTests: (data.personalityTests || []).filter(inClass),
    relationshipData: (data.relationshipData || []).filter(inClass),
  };
}

export async function getSchoolList(isAdminMode, teacherInfo) {
  try {
    if (!isAdminMode) {
      const s = teacherInfo && teacherInfo.school;
      return s ? [s] : [];
    }
    const teachers = await queryTeachers([], fsDeps);
    const schools = new Set();
    teachers.forEach((data) => { if (data.school) schools.add(data.school); });
    return [...schools].sort();
  } catch (e) {
    console.error('학교 목록 조회 오류:', e);
    return [];
  }
}

export function resolveInitialSelectedSchool({ isAdminMode, adminFilters = {}, teacherInfo = {}, schools = [] }) {
  if (isAdminMode && adminFilters.school) return adminFilters.school;
  return teacherInfo.school || schools[0] || '';
}

export function useGrowthTrendData({ isAdminMode, teacherInfo, adminFilters = {} }) {
  const [scope, setScope] = useState({ selectedSchool: '', startMonth: '', endMonth: '' });
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [researchPeriod, setResearchPeriod] = useState({
    researchPreStart: null, researchPreEnd: null, researchPostStart: null, researchPostEnd: null,
  });
  const dataLoadedRef = useRef(false);

  const loadAllData = useCallback(async (currentScope) => {
    const { selectedSchool, startMonth, endMonth } = currentScope;
    if (!selectedSchool || !startMonth || !endMonth) return;

    const school = selectedSchool;
    const startDate = `${startMonth}-01`;
    const [ey, em] = endMonth.split('-').map(Number);
    const lastDay = new Date(ey, em, 0).getDate();
    const endDate = `${endMonth}-${lastDay}`;

    try {
      const params = { school, startDate, endDate, startMonth, endMonth };
      const tests = testCollections.filter((c) => {
        if (fetchersByTestId[c.id]) return true;
        console.warn(`⚠️ 성장추이: '${c.id}' 검사의 fetcher가 없어 집계에서 제외됩니다`);
        return false;
      });

      const [students, ...testResults] = await Promise.all([
        fetchStudents(school),
        ...tests.map((c) => fetchersByTestId[c.id](params)),
      ]);

      const next = { ...EMPTY_DATA, studentData: students };
      tests.forEach((c, i) => { next[stateKeyByTestId[c.id]] = testResults[i]; });

      const scoped = applyTeacherClassScope(next, isAdminMode, teacherInfo);
      setData(scoped);
      dataLoadedRef.current = true;
    } catch (error) {
      console.error('❌ 데이터 로드 오류:', error);
    }
  }, [isAdminMode, teacherInfo]);

  const initialize = useCallback(async () => {
    setLoading(true);
    const schools = await getSchoolList(isAdminMode, teacherInfo);

    const now = new Date();
    const yearStart = now.getMonth() >= 2 ? now.getFullYear() : now.getFullYear() - 1;
    const defaultStart = `${yearStart}-03`;
    const defaultEnd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const initialScope = {
      selectedSchool: resolveInitialSelectedSchool({ isAdminMode, adminFilters, teacherInfo, schools }),
      startMonth: defaultStart,
      endMonth: defaultEnd,
    };
    setScope(initialScope);
    await loadAllData(initialScope);
    setLoading(false);
    return schools;
  }, [isAdminMode, adminFilters, teacherInfo, loadAllData]);

  const [schools, setSchools] = useState([]);
  useEffect(() => {
    let alive = true;
    (async () => {
      const list = await initialize();
      if (alive) setSchools(list);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyScope = useCallback(async (nextScope) => {
    setLoading(true);
    setScope(nextScope);
    dataLoadedRef.current = false;
    await loadAllData(nextScope);
    setLoading(false);
  }, [loadAllData]);

  const applyResearchPeriod = useCallback((next) => {
    setResearchPeriod((prev) => ({ ...prev, ...next }));
  }, []);

  const months = useMemo(() => (scope.startMonth && scope.endMonth ? getMonthList(scope.startMonth, scope.endMonth) : []), [scope.startMonth, scope.endMonth]);
  const researchPeriods = useMemo(() => getResearchPeriods(months, researchPeriod), [months, researchPeriod]);

  return {
    schools, scope, setScope, applyScope,
    ...data,
    loading,
    months,
    researchPeriod, applyResearchPeriod, researchPeriods,
    helpers: { formatMonth, getStudentKey, getStudentName, getStudentGrade, getStudentClass, getMonthFromDate, classifyEmotion },
  };
}
