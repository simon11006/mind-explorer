// 학생의 학교·학년·반·번호가 바뀔 때 본인 기록을 모두 새 정보로 옮긴다.
//
// 검사 기록은 대부분 학생 문서 ID가 아니라 학교·학년·반·번호로 찾으므로, 잘못 옮기면 다른 학생의
// 심리검사 결과가 섞인다. 그래서 순서를 둘로 나눈다.
//  1) planStudentMove: 읽기만 한다. 섞일 수 있으면 StudentMoveBlockedError로 멈춘다.
//  2) commitStudentMove: 학생 문서와 기록을 일괄 쓰기 하나로 저장한다(전부 되거나 전부 안 됨).
//     한 번에 저장할 수 있는 양을 넘으면 감정·활동 기록만 먼저 나누어 옮기고, 학생 문서와 나머지는
//     마지막에 한 번에 저장한다. 먼저 옮긴 기록에는 주인이 표시되어 다시 저장하면 이어서 끝난다.
import { getTestResultCollection } from './test-results-repository.js';
import { planCounselingMove, planRankingChange, planReportMove } from './student-linked-records.js';
import { planOwnedRecords } from './student-owned-records.js';
import {
  ALL_PLACES, FLAT, IDENTITY_KEYS, STUDENT, STUDENT_INFO, StudentMoveBlockedError, belongsToAnotherStudent,
  compositeId, identityConditions, isCompositeId, keepType, normalize, normalizeIdentity, placeData,
  placeMatches, queryDocs, sameIdentity,
} from './student-identity.js';

export { StudentMoveBlockedError, hasIdentityChanged } from './student-identity.js';

// searchIn: 화면이 그 검사의 주인을 찾을 때 보는 위치.
export const STUDENT_TESTS = [
  { type: 'sct', label: '문장완성', searchIn: [STUDENT] },
  { type: 'htp', label: '집·나무·사람', searchIn: [STUDENT_INFO] },
  { type: 'pitr', label: '빗속의 사람', searchIn: [STUDENT] },
  { type: 'kfd', label: '가족화', searchIn: [STUDENT_INFO] },
  { type: 'personality', label: '성격돋보기', searchIn: [FLAT, STUDENT_INFO] },
  { type: 'relationship', label: '교우관계', searchIn: [FLAT] },
];

const MAX_BATCH_WRITES = 500;

export async function findTests(test, identity, deps) {
  const conditionSets = test.searchIn.flatMap((place) => (
    identityConditions(identity, place.prefix, place.numberFields[0])
  ));
  // 식별자(학교_학년_반_번호)로만 주인을 알 수 있는 기록도 있다.
  if (test.type === 'relationship') conditionSets.push([['studentId', compositeId(identity)]]);
  return queryDocs(getTestResultCollection(test.type), conditionSets, deps);
}

async function findStudentsAt(identity, deps) {
  return queryDocs('students', identityConditions(identity, '', 'number'), deps);
}

// 네 값이 모두 같은 위치만 바꾸고, 값마다 원래 자료형을 지킨다.
export function buildTestUpdate(data, oldIdentity, newIdentity) {
  const update = {};
  for (const place of ALL_PLACES) {
    if (!placeMatches(data, place, oldIdentity)) continue;
    const info = placeData(data, place);
    const path = (field) => (place.prefix ? `${place.prefix}.${field}` : field);
    for (const field of ['school', 'grade', 'class']) {
      update[path(field)] = keepType(newIdentity[field], info[field]);
    }
    for (const field of place.numberFields) {
      if (normalize(info[field]) === oldIdentity.number) {
        update[path(field)] = keepType(newIdentity.number, info[field]);
      }
    }
  }
  if (data.studentId === compositeId(oldIdentity)) update.studentId = compositeId(newIdentity);
  return update;
}

// 식별자와 개별 값이 서로 다른 학생을 가리키는 문서.
export function hasConflictingId({ data }, oldIdentity) {
  if (!isCompositeId(data.studentId)) return false;
  if (data.studentId !== compositeId(oldIdentity)) return true;
  const flat = { ...data, number: data.studentNumber ?? data.number };
  return IDENTITY_KEYS.some((key) => normalize(flat[key]) && normalize(flat[key]) !== oldIdentity[key]);
}

function requireDeps(deps) {
  for (const key of ['db', 'collection', 'doc', 'query', 'where', 'getDoc', 'getDocs', 'writeBatch']) {
    if (!deps?.[key]) throw new Error(`Missing Firestore dependency: ${key}`);
  }
}

// 읽기만 한다. 안전하면 옮길 문서와 바꿀 값을 돌려준다.
export async function planStudentMove(student, newInfo, deps) {
  requireDeps(deps);
  const oldIdentity = normalizeIdentity(student);
  const newIdentity = normalizeIdentity(newInfo);

  if (!student.id || IDENTITY_KEYS.some((key) => !oldIdentity[key] || !newIdentity[key])) {
    throw new StudentMoveBlockedError('학교·학년·반·번호 중 비어 있는 값이 있어 변경하지 않았습니다.');
  }

  const latest = await deps.getDoc(deps.doc(deps.db, 'students', student.id));
  if (!latest.exists() || !sameIdentity(normalizeIdentity(latest.data()), oldIdentity)) {
    throw new StudentMoveBlockedError('다른 곳에서 학생 정보가 먼저 바뀌어 변경하지 않았습니다.\n새로고침한 뒤 다시 시도해주세요.');
  }

  const [studentsAtOld, studentsAtNew] = await Promise.all([
    findStudentsAt(oldIdentity, deps),
    findStudentsAt(newIdentity, deps),
  ]);
  if (studentsAtNew.some((found) => found.id !== student.id)) {
    throw new StudentMoveBlockedError('바꾸려는 번호를 이미 다른 학생이 사용하고 있어 변경하지 않았습니다.');
  }
  if (studentsAtOld.some((found) => found.id !== student.id)) {
    throw new StudentMoveBlockedError('지금 같은 번호를 쓰는 학생이 두 명 이상이라 검사 기록의 주인을 구분할 수 없어 변경하지 않았습니다.');
  }

  const results = await Promise.all(STUDENT_TESTS.map(async (test) => {
    const [current, target] = await Promise.all([
      findTests(test, oldIdentity, deps),
      findTests(test, newIdentity, deps),
    ]);
    return { test, current, target: target.filter(({ data }) => data.studentId !== student.id) };
  }));

  const movedTests = Object.fromEntries(results.map(({ test, current }) => [test.type, current]));
  const [counseling, reports, owned, rankings] = await Promise.all([
    planCounselingMove(student, newInfo.name || student.name, oldIdentity, newIdentity, deps),
    planReportMove(student, oldIdentity, newIdentity, movedTests, deps),
    planOwnedRecords(student, { ...newInfo, name: newInfo.name || student.name }, oldIdentity, newIdentity, deps),
    planRankingChange(oldIdentity, newIdentity, deps),
  ]);

  const occupied = [
    ...results.map(({ test, target }) => ({ label: test.label, count: target.length })),
    { label: '상담 기록', count: counseling.occupied },
    { label: '종합보고서', count: reports.occupied },
    ...owned.occupied,
  ].filter(({ count }) => count > 0);
  if (occupied.length > 0) {
    const summary = occupied.map(({ label, count }) => `${label} ${count}건`).join(', ');
    throw new StudentMoveBlockedError(
      `새 번호에 다른 학생의 것일 수 있는 기록이 있어 변경하지 않았습니다.\n(${summary})\n기록이 섞이지 않도록 다른 번호를 선택하거나 관리자에게 문의해주세요.`,
    );
  }

  for (const { test, current } of results) {
    for (const found of current) {
      if (hasConflictingId(found, oldIdentity) || await belongsToAnotherStudent(found, student, deps)) {
        throw new StudentMoveBlockedError(
          `지금 번호에 다른 학생의 것일 수 있는 ${test.label} 검사 기록이 있어 변경하지 않았습니다.\n기록이 섞이지 않도록 관리자에게 문의해주세요.`,
        );
      }
    }
  }

  const writes = [
    ...results.flatMap(({ current }) => current.map(({ ref, data }) => ({
      kind: 'update', ref, data: buildTestUpdate(data, oldIdentity, newIdentity),
    }))),
    ...counseling.writes,
    ...reports.writes,
    ...owned.writes,
    ...rankings,
  ];
  if (writes.length + 1 > MAX_BATCH_WRITES) {
    throw new StudentMoveBlockedError('옮길 기록이 너무 많아 한 번에 안전하게 저장할 수 없습니다.\n관리자에게 문의해주세요.');
  }
  return {
    studentId: student.id, writes, bulk: owned.bulk, leftCount: owned.leftCount + counseling.left,
  };
}

// 이름이나 자료형만 바꿀 때: 본인 기록에 저장된 값도 맞춘다.
export async function planStudentRename(student, newInfo, deps) {
  requireDeps(deps);
  const identity = normalizeIdentity(student);
  const [counseling, owned] = await Promise.all([
    planCounselingMove(student, newInfo.name, identity, identity, deps),
    planOwnedRecords(student, newInfo, identity, identity, deps),
  ]);
  const writes = [...counseling.writes, ...owned.writes];
  if (writes.length + 1 > MAX_BATCH_WRITES) {
    throw new StudentMoveBlockedError('바꿀 기록이 너무 많아 한 번에 안전하게 저장할 수 없습니다.\n관리자에게 문의해주세요.');
  }
  return { studentId: student.id, writes, bulk: owned.bulk, leftCount: 0 };
}

function addWrites(batch, writes) {
  writes.forEach(({ kind, ref, data }) => {
    if (kind === 'delete') batch.delete(ref);
    else batch[kind](ref, data);
  });
}

export async function commitStudentMove(plan, studentUpdate, deps) {
  let finalWrites = [...plan.bulk.flat(), ...plan.writes];
  if (finalWrites.length + 1 > MAX_BATCH_WRITES) {
    finalWrites = plan.writes;
    let chunk = [];
    const flush = async () => {
      if (chunk.length === 0) return;
      const batch = deps.writeBatch(deps.db);
      addWrites(batch, chunk);
      await batch.commit();
      chunk = [];
    };
    for (const unit of plan.bulk) {
      if (chunk.length + unit.length > MAX_BATCH_WRITES) await flush();
      chunk.push(...unit);
    }
    await flush();
  }

  const batch = deps.writeBatch(deps.db);
  batch.update(deps.doc(deps.db, 'students', plan.studentId), { ...studentUpdate, updatedAt: new Date() });
  addWrites(batch, finalWrites);
  await batch.commit();
}
