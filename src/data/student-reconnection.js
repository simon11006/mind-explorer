// 관리자의 '학생 데이터 재연결'과 '상담 기록 이름 일괄 변경'.
// 번호만 같은 기록은 작년 같은 번호 학생의 것일 수 있으므로, 이름이나 학생 ID까지 맞아야 본인 것으로 본다.
import { planAnalysisReports } from './student-linked-records.js';
import { OWNED_RECORDS, planOwnedRecords, storedNames } from './student-owned-records.js';
import { STUDENT_TESTS, buildTestUpdate, commitStudentMove, findTests, hasConflictingId } from './student-tests-move.js';
import {
  ALL_PLACES, StudentMoveBlockedError, identityConditions, isCompleteIdentity, normalize, normalizeIdentity,
  placeData, queryDocs, sameIdentity,
} from './student-identity.js';

const MAX_BATCH_WRITES = 450;

function isOwnTest(record, student, identity) {
  const studentId = normalize(record.data.studentId);
  if (studentId === student.id) return true;
  if (hasConflictingId(record, identity)) return false;
  if (studentId && studentId !== Object.values(identity).join('_')) return false;
  const names = [...ALL_PLACES.map((place) => normalize(placeData(record.data, place)?.name)), ...storedNames(record.data)]
    .filter(Boolean);
  return names.length > 0 && names.every((name) => name === normalize(student.name));
}

// 읽기만 한다. 반환: { counts, plan } — plan을 commitReconnection에 넘기면 연결한다.
export async function findReconnectable(studentId, oldInfo, deps) {
  const snapshot = studentId ? await deps.getDoc(deps.doc(deps.db, 'students', studentId)) : null;
  if (!snapshot?.exists()) throw new StudentMoveBlockedError('학생 정보를 찾을 수 없습니다.');
  const student = { ...snapshot.data(), id: studentId };
  const oldIdentity = normalizeIdentity(oldInfo);
  const newIdentity = normalizeIdentity(student);
  if (!isCompleteIdentity(oldIdentity) || !isCompleteIdentity(newIdentity) || sameIdentity(oldIdentity, newIdentity)) {
    throw new StudentMoveBlockedError('학생의 지금 정보와 다른 기존 학교·학년·반·번호를 모두 입력해주세요.');
  }

  const studentsAtOld = await queryDocs('students', identityConditions(oldIdentity, '', 'number'), deps);
  if (studentsAtOld.some(({ id, data }) => id !== student.id && normalize(data.name) === normalize(student.name))) {
    throw new StudentMoveBlockedError('기존 번호에 이름이 같은 다른 학생이 있어 기록의 주인을 구분할 수 없습니다.');
  }

  const plans = {};
  for (const key of ['emotions', 'worryPosts']) {
    plans[key] = await planOwnedRecords(
      student, student, oldIdentity, newIdentity, deps,
      { types: OWNED_RECORDS.filter((type) => type.key === key), relations: ['own'] },
    );
  }
  const tests = {};
  for (const type of ['sct', 'htp']) {
    const found = await findTests(STUDENT_TESTS.find((test) => test.type === type), oldIdentity, deps);
    tests[type] = found.filter((record) => isOwnTest(record, student, oldIdentity));
  }
  const reports = await planAnalysisReports(tests, oldIdentity, newIdentity, deps);

  return {
    counts: {
      emotions: plans.emotions.bulk.length,
      sct: tests.sct.length,
      htp: tests.htp.length,
      worryPosts: plans.worryPosts.writes.length,
    },
    plan: {
      studentId,
      bulk: plans.emotions.bulk,
      leftCount: 0,
      writes: [
        ...plans.worryPosts.writes,
        ...[...tests.sct, ...tests.htp].map(({ ref, data }) => ({
          kind: 'update', ref, data: buildTestUpdate(data, oldIdentity, newIdentity),
        })),
        ...reports,
      ],
    },
  };
}

export async function commitReconnection({ plan }, deps) {
  await commitStudentMove(plan, {}, deps);
}

// 학생 ID가 적힌 상담 기록만 그 학생의 지금 이름으로 바꾼다.
export async function syncCounselingNames(deps) {
  const readAll = (name) => queryDocs(name, [[]], deps);
  const [students, records] = await Promise.all([readAll('students'), readAll('counselingRecords')]);
  const names = new Map(students.map(({ id, data }) => [id, data.name]));
  const verified = records.filter(({ data }) => names.get(data.studentId));
  const changed = verified.filter(({ data }) => data.studentName !== names.get(data.studentId));

  for (let i = 0; i < changed.length; i += MAX_BATCH_WRITES) {
    const batch = deps.writeBatch(deps.db);
    changed.slice(i, i + MAX_BATCH_WRITES).forEach(({ ref, data }) => {
      batch.update(ref, { studentName: names.get(data.studentId), updatedAt: new Date() });
    });
    await batch.commit();
  }
  return {
    total: records.length,
    updated: changed.length,
    unchanged: verified.length - changed.length,
    unverified: records.length - verified.length,
  };
}
