import { useCallback, useEffect, useState } from 'react';
import { db, collection, query, where, getDocs } from '../../app/firebase.js';

/*
 * 교우관계는 PITR/KFD와 달리 검사 결과(relationshipResults)와 교사용 보고서
 * (relationshipTeacherReports)가 별도 컬렉션이다 — 테스트 문서 하나에 teacherAnalysis가
 * 붙어있지 않다. classic의 rtrFetchLatestRel/rtrFetchCachedReport
 * (src/ui/teacher-relationship/relationship-classic.js)와 동일하게 2단계로 조회한다:
 * 1) 학생별 최신 relationshipResults 문서를 찾고, 2) 그 문서 id로
 * relationshipTeacherReports 존재 여부를 확인한다.
 *
 * classic의 실제 클릭 핸들러(openRelationshipTeacherReport → rtrFetchLatestRel)는 월/분기
 * 필터 없이 "전체 중 최신"을 기준으로 보기/생성을 가르므로, 이 훅도 동일하게 월 필터를
 * 걸지 않는다(같은 파일의 목록 조회 코드가 month로 필터링하는 것과는 다른 용도).
 */
export function useRelationshipStatuses(sortedStudents) {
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
      if (school) conditions.push(where('school', '==', school));
      if (grade) conditions.push(where('grade', '==', String(grade)));
      if (classNum) conditions.push(where('class', '==', String(classNum)));

      const resultsSnap = await getDocs(query(collection(db, 'relationshipResults'), ...conditions));

      const latestByNumber = {};
      resultsSnap.forEach((docSnap) => {
        const data = docSnap.data();
        const number = data.studentNumber ?? data.number;
        if (number === undefined || number === null) return;
        const key = String(number);
        const time = data.testDate?.toDate?.() || new Date(data.testDate || data.createdAt || data.date || 0);
        const existing = latestByNumber[key];
        if (!existing || time > existing.time) {
          latestByNumber[key] = { id: docSnap.id, time };
        }
      });

      const entries = Object.entries(latestByNumber);
      const generatedPairs = await Promise.all(entries.map(async ([number, latest]) => {
        const reportSnap = await getDocs(query(
          collection(db, 'relationshipTeacherReports'),
          where('relationshipResultId', '==', latest.id)
        ));
        return [number, !reportSnap.empty];
      }));
      const generatedByNumber = Object.fromEntries(generatedPairs);

      const statuses = {};
      entries.forEach(([number, latest]) => {
        statuses[number] = {
          relationshipCompleted: true,
          relationshipResultId: latest.id,
          relationshipReportGenerated: !!generatedByNumber[number],
        };
      });

      setState({ loading: false, statuses });
    } catch (error) {
      console.error('교우관계 검사 현황 조회 오류:', error);
      setState({ loading: false, statuses: {} });
    }
  }, [sortedStudents?.length, school, grade, classNum]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return state;
}
