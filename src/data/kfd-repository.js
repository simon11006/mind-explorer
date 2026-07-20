import { createTestResult, queryTestResults } from './test-results-repository.js';

export function buildKfdTestPayload({ user, drawing, answers, analysis }) {
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const iso = now.toISOString();
  return {
    studentId: user.id,
    studentInfo: { school: user.school, grade: user.grade, class: user.class, number: user.number, name: user.name },
    date,
    timestamp: iso,
    createdAt: iso,
    completedAt: iso,
    drawing,
    answers,
    questionsAndAnswers: answers,
    analysis: analysis || null,
    teacherAnalysis: null,
    teacherReportGeneratedAt: null,
  };
}

export async function saveKfdTest({ user, drawing, answers, analysis }, deps) {
  const payload = buildKfdTestPayload({ user, drawing, answers, analysis });
  const docRef = await createTestResult('kfd', payload, deps);
  return docRef.id;
}

export async function fetchKfdTestHistory(user, deps) {
  const conditions = [
    ['studentInfo.school', '==', user.school],
    ['studentInfo.grade', '==', user.grade],
    ['studentInfo.class', '==', user.class],
    ['studentInfo.number', '==', user.number],
  ];
  const results = await queryTestResults('kfd', conditions, deps);
  // 그림 없는 빈 문서(오류/중복 저장 잔재)는 실제 검사를 가리지 않도록 제외.
  const valid = results.filter((t) => t && t.drawing);
  const test = valid.reduce((latest, cur) => {
    if (!latest) return cur;
    return new Date(cur.timestamp) > new Date(latest.timestamp) ? cur : latest;
  }, null);
  return { test, count: valid.length };
}

export async function fetchLatestKfdTest(user, deps) {
  const history = await fetchKfdTestHistory(user, deps);
  return history.test;
}
