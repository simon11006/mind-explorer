import { createTestResult, fetchTestResult, queryTestResults } from './test-results-repository.js';

export function buildPitrPayload({ student, drawingDataUrl, responses, analysis, now = new Date() }) {
  const date = now.toISOString().slice(0, 10);
  return {
    testType: 'pitr',
    student: {
      school: student?.school || '',
      grade: student?.grade || '',
      class: student?.class || '',
      number: student?.number || student?.studentNumber || '',
      name: student?.name || '',
    },
    drawing: {
      pitr: drawingDataUrl,
    },
    drawings: {
      pitr: drawingDataUrl,
    },
    responses,
    analysis,
    date,
    createdAt: now.toISOString(),
    completedAt: now.toISOString(),
    shared: true,
  };
}

export async function savePitrTest(payload, deps) {
  return createTestResult('pitr', payload, deps);
}

export async function fetchPitrTest(id, deps) {
  return fetchTestResult('pitr', id, deps);
}

export async function queryPitrTestsByStudent(student, deps) {
  const school = student?.school || '';
  const grade = student?.grade || '';
  const cls = student?.class || '';
  const number = student?.number || student?.studentNumber || '';
  const numberStr = String(number);

  const base = [
    ['student.school', '==', school],
    ['student.grade', '==', grade],
    ['student.class', '==', cls],
  ];
  const records = await queryTestResults('pitr', [...base, ['student.number', '==', number]], deps);
  if (records.length || number === numberStr) return records;
  return queryTestResults('pitr', [...base, ['student.number', '==', numberStr]], deps);
}
