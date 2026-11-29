// 학생 한 명과 본인 기록을 모두 삭제한다.
//  1) 지울 문서를 모두 찾는다(읽기만). 하나라도 조회하지 못하면 아무것도 지우지 않는다.
//  2) 나누어 지우고 학생 문서는 마지막 묶음에 넣는다. 중간에 실패해도 다시 삭제하면 끝낼 수 있다.
import { findComprehensiveReport, findTestReports, isOwnCounseling, planRankingChange } from './student-linked-records.js';
import { findOwnedRecords, storedNames } from './student-owned-records.js';
import {
  ALL_PLACES, StudentMoveBlockedError, belongsToAnotherStudent, identityConditions, isCompleteIdentity,
  normalize, normalizeIdentity, placeData, queryDocs, sameIdentity,
} from './student-identity.js';
import { STUDENT_TESTS, findTests, hasConflictingId } from './student-tests-move.js';

const MAX_BATCH_WRITES = 450;

async function commitInChunks(writes, deps) {
  for (let i = 0; i < writes.length; i += MAX_BATCH_WRITES) {
    const batch = deps.writeBatch(deps.db);
    writes.slice(i, i + MAX_BATCH_WRITES).forEach(({ kind, ref, data }) => {
      if (kind === 'delete') batch.delete(ref);
      else batch.update(ref, data);
    });
    await batch.commit();
  }
}

function testNames(data) {
  return [...ALL_PLACES.map((place) => normalize(placeData(data, place)?.name)), ...storedNames(data)].filter(Boolean);
}

async function collect(student, deps) {
  const studentRef = deps.doc(deps.db, 'students', student.id);
  const latest = await deps.getDoc(studentRef);
  const identity = normalizeIdentity(student);
  if (!latest.exists() || !sameIdentity(normalizeIdentity(latest.data()), identity)) {
    throw new StudentMoveBlockedError('다른 곳에서 학생 정보가 먼저 바뀌어 삭제하지 않았습니다.\n새로고침한 뒤 다시 시도해주세요.');
  }

  const complete = isCompleteIdentity(identity);
  const sharing = complete
    ? (await queryDocs('students', identityConditions(identity, '', 'number'), deps)).filter(({ id }) => id !== student.id)
    : [];
  const name = normalize(student.name);
  // 같은 번호·같은 이름이 또 있으면 중복 등록이다. 남는 학생이 계속 쓰는 기록이므로 문서 ID로만 구분한다.
  const duplicated = sharing.some(({ data }) => normalize(data.name) === name);
  const isOwnByName = (names) => !duplicated && names.length > 0 && names.every((value) => value === name);

  const groups = {};
  const owned = await findOwnedRecords(student, identity, deps);
  owned.forEach(({ type, found }) => {
    groups[type.key] = found.filter(({ data, relation }) => {
      const hasOwnId = [...type.owner, 'movedStudentId'].some((field) => data[field] === student.id);
      if (relation === 'own') return hasOwnId || !duplicated;
      return relation === 'attached' && sharing.length === 0;
    });
  });

  const tests = {};
  await Promise.all(STUDENT_TESTS.map(async (test) => {
    const found = complete ? await findTests(test, identity, deps) : [];
    tests[test.type] = [];
    for (const record of found) {
      let isOwn = record.data.studentId === student.id;
      if (!isOwn && sharing.length > 0) {
        isOwn = isOwnByName(testNames(record.data)) && !hasConflictingId(record, identity);
      } else if (!isOwn) {
        isOwn = !hasConflictingId(record, identity) && !await belongsToAnotherStudent(record, student, deps);
      }
      if (isOwn) tests[test.type].push(record);
    }
  }));

  const counseling = await queryDocs('counselingRecords', [
    ...(complete ? identityConditions(identity, '', 'studentNumber') : []),
    [['studentId', student.id]],
  ], deps);
  groups.counselingRecords = [];
  for (const record of counseling) {
    const isOwn = record.data.studentId === student.id
      || (!duplicated && await isOwnCounseling(record, student, identity, deps));
    if (isOwn) groups.counselingRecords.push(record);
  }

  groups.reports = complete ? await findTestReports(tests, identity, deps) : [];
  if (complete && sharing.length === 0) {
    const report = await findComprehensiveReport(identity, deps);
    if (report && !await belongsToAnotherStudent(report, student, deps)) groups.reports.push(report);
  }
  const rankings = sharing.length === 0 ? await planRankingChange(identity, null, deps) : [];
  // 보고서는 검사로 찾으므로 먼저 지운다. 중간에 실패해도 다시 찾을 수 있다.
  const { reports, ...rest } = groups;
  return { studentRef, rankings, groups: { reports, ...rest, ...tests } };
}

// 반환: 종류별 삭제한 문서 수
export async function deleteStudentAndRecords(student, deps) {
  try {
    const { studentRef, rankings, groups } = await collect(student, deps);
    const deletions = [...Object.values(groups).flat(), { ref: studentRef }].map(({ ref }) => ({ kind: 'delete', ref }));
    await commitInChunks([...rankings, ...deletions], deps);
    return Object.fromEntries(Object.entries(groups).map(([key, found]) => [key, found.length]));
  } catch (error) {
    if (!error.userMessage) {
      error.userMessage = '학생의 기록을 모두 지우지 못해 학생 정보를 남겨 두었습니다.\n인터넷 연결을 확인하고 다시 삭제해주세요.';
    }
    throw error;
  }
}
