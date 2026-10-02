import { useCallback, useEffect, useState } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { queryTestResults } from '../../data/test-results-repository.js';

const fsDeps = { db, collection, query, where, getDocs };

function toTime(test) {
  const value = test?.createdAt || test?.completedAt || test?.date;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

// 검사 한 건 → 검사 결과 표의 칸 상태.
// 교사용 보고서(teacherAnalysis)는 교사가 '생성'을 눌러야 만들어진다. 예전에는 학생이 검사를
// 마칠 때 함께 저장되는 기본 분석(analysis.teacherReport/riskSignals)만 있어도 '생성됨'으로 보고
// 위험도 칩을 띄워서, 칩을 누르면 그제야 AI 분석이 시작됐다(결과가 없는데 결과처럼 보임).
export function pitrStatusFromTest(test) {
  const teacherAnalysis = test?.teacherAnalysis || null;
  return {
    pitr: true,
    pitrTest: test,
    pitrReportGenerated: !!teacherAnalysis,
    pitrRiskLevel: teacherAnalysis?.riskLevel || null,
  };
}

export function usePitrStatuses(sortedStudents) {
  const first = sortedStudents?.[0];
  const school = first?.school;
  const grade = first?.grade;
  const classNum = first?.class;
  const [state, setState] = useState({ loading: true, statuses: {} });

  const fetchData = useCallback(async () => {
    if (!sortedStudents?.length) {
      setState({ loading: false, statuses: {} });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    try {
      const conditions = [];
      if (school) conditions.push(['student.school', '==', school]);
      if (grade) conditions.push(['student.grade', '==', grade]);
      if (classNum) conditions.push(['student.class', '==', classNum]);
      let tests = await queryTestResults('pitr', conditions, fsDeps);

      if (!tests.length && (grade || classNum)) {
        const retry = [];
        if (school) retry.push(['student.school', '==', String(school)]);
        if (grade) retry.push(['student.grade', '==', String(grade)]);
        if (classNum) retry.push(['student.class', '==', String(classNum)]);
        tests = await queryTestResults('pitr', retry, fsDeps);
      }

      const latestByNumber = {};
      tests.forEach((test) => {
        const num = test.student?.number;
        if (num === undefined || num === null) return;
        // 그림 없는 빈 문서(오류/중복 저장 잔재)는 실제 검사를 가리지 않도록 제외.
        if (!test.drawing?.pitr && !test.drawings?.pitr) return;
        const key = String(num);
        if (!latestByNumber[key] || toTime(test) >= toTime(latestByNumber[key])) {
          latestByNumber[key] = test;
        }
      });

      const statuses = {};
      Object.entries(latestByNumber).forEach(([num, test]) => {
        statuses[num] = pitrStatusFromTest(test);
      });
      setState({ loading: false, statuses });
    } catch (error) {
      console.error('PITR 검사 현황 조회 오류:', error);
      setState({ loading: false, statuses: {} });
    }
  }, [sortedStudents?.length, school, grade, classNum]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return state;
}
