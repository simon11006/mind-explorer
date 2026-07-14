import { queryTestResults } from '../../data/test-results-repository.js';
import { normalizePitrTeacherAnalysis } from '../../data/pitr-result-helpers.js';
import { normalizeTeacherAnalysis as normalizeKfdTeacherAnalysis } from '../../data/kfd-result-helpers.js';

/*
 * "종합분석" 보고서 생성 시 PITR/KFD가 있으면 반영하기 위해, 학생 1명의 최신 PITR/KFD 검사를
 * 조회한다. src/ui/teacher-tests/usePitrStatuses.js·useKfdStatuses.js(학급 전체 조회, React
 * 훅)와 같은 Firestore 조회 패턴을 학생 1명 조회로 축소한 버전 — 이 함수는 React 훅이 아니라
 * classic(overview-classic.js, generateComprehensiveReport 래퍼)에서도 직접 호출할 수 있는
 * 순수 async 함수다. PITR은 studentInfo.school/grade/class를 `student.` 필드로,
 * KFD는 `studentInfo.` 필드로 저장한다 — 두 컬렉션의 필드명이 실제로 다르다(각 훅 파일 참고).
 */
function toTime(value) {
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

async function fetchLatestPitrAnalysis(studentInfo, deps) {
  const conditions = [
    ['student.school', '==', String(studentInfo.school)],
    ['student.grade', '==', String(studentInfo.grade)],
    ['student.class', '==', String(studentInfo.class)],
  ];
  let tests = await queryTestResults('pitr', conditions, deps);
  if (!tests.length) {
    tests = await queryTestResults('pitr', [
      ['student.school', '==', String(studentInfo.school)],
      ['student.grade', '==', parseInt(studentInfo.grade, 10)],
      ['student.class', '==', parseInt(studentInfo.class, 10)],
    ], deps);
  }
  const mine = tests.filter((t) => String(t.student?.number) === String(studentInfo.number) && (t.drawing?.pitr || t.drawings?.pitr));
  if (!mine.length) return null;
  mine.sort((a, b) => toTime(b.testDate || b.createdAt || b.date) - toTime(a.testDate || a.createdAt || a.date));
  return normalizePitrTeacherAnalysis(mine[0].teacherAnalysis);
}

async function fetchLatestKfdAnalysis(studentInfo, deps) {
  const conditions = [
    ['studentInfo.school', '==', String(studentInfo.school)],
    ['studentInfo.grade', '==', String(studentInfo.grade)],
    ['studentInfo.class', '==', String(studentInfo.class)],
  ];
  let tests = await queryTestResults('kfd', conditions, deps);
  if (!tests.length) {
    tests = await queryTestResults('kfd', [
      ['studentInfo.school', '==', String(studentInfo.school)],
      ['studentInfo.grade', '==', parseInt(studentInfo.grade, 10)],
      ['studentInfo.class', '==', parseInt(studentInfo.class, 10)],
    ], deps);
  }
  const mine = tests.filter((t) => String(t.studentInfo?.number) === String(studentInfo.number) && t.drawing);
  if (!mine.length) return null;
  mine.sort((a, b) => toTime(b.timestamp) - toTime(a.timestamp));
  return normalizeKfdTeacherAnalysis(mine[0].teacherAnalysis);
}

export async function loadLatestPitrKfdAnalyses(studentInfo, deps) {
  const [pitr, kfd] = await Promise.all([
    fetchLatestPitrAnalysis(studentInfo, deps).catch((err) => { console.error('PITR 분석 조회 오류(종합분석용):', err); return null; }),
    fetchLatestKfdAnalysis(studentInfo, deps).catch((err) => { console.error('KFD 분석 조회 오류(종합분석용):', err); return null; }),
  ]);
  return { pitr, kfd };
}
