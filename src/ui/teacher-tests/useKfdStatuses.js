import { useState, useEffect, useCallback } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';
import { queryTestResults } from '../../data/test-results-repository.js';

const fsDeps = { db, collection, query, where, getDocs };

/*
 * 검사결과 탭(#test-status-section)의 SCT/HTP/성격/종합 상태(studentTestStatus)는
 * overview-classic.js의 loadTestsOverviewData()가 하드코딩된 타입별 Firestore 조회로
 * 직접 채운다(클래식 파일 소유 — 코드 추가 금지, ROADMAP §3). KFD는 그 객체에 끼어들지 않고
 * 이 훅이 스스로 학급 전체 kfd_tests를 조회해, TeacherTestsView.jsx 안에서
 * studentTestStatus와는 별도로 학생 번호 기준으로 병합해 렌더한다.
 *
 * 조회 방식은 overview-classic.js의 getAllHTPTests(school, grade, classNum)를 준용:
 * 문자열 조건으로 먼저 조회하고, 결과가 없으면 숫자 타입으로 재시도한다
 * (Firestore에 저장된 studentInfo.grade/class 타입이 문서마다 문자열/숫자로 섞여 있을 수 있음).
 */
export function useKfdStatuses(sortedStudents) {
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
      const stringConditions = [];
      if (school) stringConditions.push(['studentInfo.school', '==', String(school)]);
      if (grade) stringConditions.push(['studentInfo.grade', '==', String(grade)]);
      if (classNum) stringConditions.push(['studentInfo.class', '==', String(classNum)]);

      let tests = await queryTestResults('kfd', stringConditions, fsDeps);

      if (!tests.length && (grade || classNum)) {
        const numericConditions = [];
        if (school) numericConditions.push(['studentInfo.school', '==', String(school)]);
        if (grade) numericConditions.push(['studentInfo.grade', '==', parseInt(grade, 10)]);
        if (classNum) numericConditions.push(['studentInfo.class', '==', parseInt(classNum, 10)]);
        tests = await queryTestResults('kfd', numericConditions, fsDeps);
      }

      const byNumber = {};
      tests.forEach((test) => {
        const num = test.studentInfo?.number;
        if (num === undefined || num === null) return;
        // 그림이 없는 빈 문서(오류/중복 저장 잔재)는 실제 검사를 가리지 않도록 제외.
        if (!test.drawing) return;
        const existing = byNumber[num];
        if (!existing || new Date(test.timestamp) > new Date(existing.timestamp)) {
          byNumber[num] = test;
        }
      });

      const statuses = {};
      Object.entries(byNumber).forEach(([num, test]) => {
        statuses[num] = {
          kfd: true,
          kfdTest: test,
          kfdReportGenerated: !!test.teacherAnalysis,
          kfdRiskLevel: test.teacherAnalysis?.riskLevel || null,
        };
      });

      setState({ loading: false, statuses });
    } catch (err) {
      console.error('KFD 검사 현황 조회 오류:', err);
      setState({ loading: false, statuses: {} });
    }
  }, [sortedStudents?.length, school, grade, classNum]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return state;
}
