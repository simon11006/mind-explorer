// 학생의 학교·학년·반·번호가 바뀔 때 검사 6종의 기록을 새 정보로 옮긴다.
//
// 검사 기록은 대부분 학생 문서 ID가 아니라 학교·학년·반·번호로 찾으므로, 잘못 옮기면 다른 학생의
// 심리검사 결과가 섞인다. 그래서 순서를 둘로 나눈다.
//  1) planStudentMove: 읽기만 한다. 섞일 수 있으면 StudentMoveBlockedError로 멈춘다.
//  2) commitStudentMove: 학생 문서와 검사 기록을 일괄 쓰기 하나로 저장한다(전부 되거나 전부 안 됨).
import { getTestResultCollection } from './test-results-repository.js';

const IDENTITY_KEYS = ['school', 'grade', 'class', 'number'];

// 문서 안에서 학생 정보가 있을 수 있는 곳. prefix가 빈 값이면 문서 맨 위다.
const FLAT = { prefix: '', numberFields: ['studentNumber', 'number'] };
const STUDENT = { prefix: 'student', numberFields: ['number'] };
const STUDENT_INFO = { prefix: 'studentInfo', numberFields: ['number'] };
const ALL_PLACES = [FLAT, STUDENT, STUDENT_INFO];

// searchIn: 화면이 그 검사의 주인을 찾을 때 보는 위치.
const TESTS = [
  { type: 'sct', label: '문장완성', searchIn: [STUDENT] },
  { type: 'htp', label: '집·나무·사람', searchIn: [STUDENT_INFO] },
  { type: 'pitr', label: '빗속의 사람', searchIn: [STUDENT] },
  { type: 'kfd', label: '가족화', searchIn: [STUDENT_INFO] },
  { type: 'personality', label: '성격돋보기', searchIn: [FLAT, STUDENT_INFO] },
  { type: 'relationship', label: '교우관계', searchIn: [FLAT] },
];

const MAX_BATCH_WRITES = 500;

export class StudentMoveBlockedError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StudentMoveBlockedError';
    this.userMessage = message;
  }
}

// 4와 '4'를 같은 값으로 비교하기 위한 글자 형태. 빈 값은 ''가 된다.
function normalize(value) {
  if (value === undefined || value === null || Number.isNaN(value)) return '';
  return String(value).trim();
}

function normalizeIdentity(info) {
  return Object.fromEntries(IDENTITY_KEYS.map((key) => [key, normalize(info?.[key])]));
}

function sameIdentity(a, b) {
  return IDENTITY_KEYS.every((key) => a[key] === b[key]);
}

export function hasIdentityChanged(oldInfo, newInfo) {
  return !sameIdentity(normalizeIdentity(oldInfo), normalizeIdentity(newInfo));
}

function isDigits(text) {
  return /^\d+$/.test(text);
}

// Firestore의 ==는 자료형까지 비교하므로 숫자와 문자열을 모두 찾는다.
function storedVariants(text) {
  return isDigits(text) ? [Number(text), text] : [text];
}

function keepType(text, original) {
  return typeof original === 'number' && isDigits(text) ? Number(text) : text;
}

function compositeId(identity) {
  return IDENTITY_KEYS.map((key) => identity[key]).join('_');
}

function isCompositeId(value) {
  return typeof value === 'string' && /_[^_]+_[^_]+_\d+$/.test(value);
}

function placeData(data, place) {
  return place.prefix ? data[place.prefix] : data;
}

function placeMatches(data, place, identity) {
  const info = placeData(data, place);
  if (!info || typeof info !== 'object') return false;
  const number = place.numberFields.map((field) => normalize(info[field])).find(Boolean) || '';
  return sameIdentity(normalizeIdentity({ ...info, number }), identity);
}

function identityConditions(identity, prefix, numberField) {
  const path = (field) => (prefix ? `${prefix}.${field}` : field);
  const sets = [];
  for (const grade of storedVariants(identity.grade)) {
    for (const cls of storedVariants(identity.class)) {
      for (const number of storedVariants(identity.number)) {
        sets.push([
          [path('school'), identity.school],
          [path('grade'), grade],
          [path('class'), cls],
          [path(numberField), number],
        ]);
      }
    }
  }
  return sets;
}

async function queryDocs(collectionName, conditionSets, deps) {
  const ref = deps.collection(deps.db, collectionName);
  const snapshots = await Promise.all(conditionSets.map((conditions) => (
    deps.getDocs(deps.query(ref, ...conditions.map(([field, value]) => deps.where(field, '==', value))))
  )));
  const found = new Map();
  snapshots.forEach((snapshot) => snapshot.docs.forEach((docSnap) => {
    found.set(docSnap.id, { id: docSnap.id, ref: docSnap.ref, data: docSnap.data() });
  }));
  return [...found.values()];
}

async function findTests(test, identity, deps) {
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
function buildTestUpdate(data, oldIdentity, newIdentity) {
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
function hasConflictingId({ data }, oldIdentity) {
  if (!isCompositeId(data.studentId)) return false;
  if (data.studentId !== compositeId(oldIdentity)) return true;
  const flat = { ...data, number: data.studentNumber ?? data.number };
  return IDENTITY_KEYS.some((key) => normalize(flat[key]) && normalize(flat[key]) !== oldIdentity[key]);
}

// 예전 번호 변경 때 남은 다른 학생의 기록인지, 문서에 적힌 학생 문서 ID와 이름으로 확인한다.
// 이름만 다르면 개명·오타 수정일 수 있으므로, 그 이름의 다른 학생이 실제로 있을 때만 남의 기록으로 본다.
async function belongsToAnotherStudent({ data }, student, deps) {
  const { studentId } = data;
  if (studentId === student.id) return false;
  if (typeof studentId === 'string' && studentId && !studentId.includes('/') && !isCompositeId(studentId)) {
    const owner = await deps.getDoc(deps.doc(deps.db, 'students', studentId));
    if (owner.exists()) return true;
  }

  const names = ALL_PLACES.map((place) => normalize(placeData(data, place)?.name)).filter(Boolean);
  if (names.length === 0 || names.includes(normalize(student.name))) return false;
  const sameName = await queryDocs(
    'students',
    [...new Set(names)].map((name) => [['school', normalize(student.school)], ['name', name]]),
    deps,
  );
  return sameName.some((found) => found.id !== student.id);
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

  const results = await Promise.all(TESTS.map(async (test) => {
    const [current, target] = await Promise.all([
      findTests(test, oldIdentity, deps),
      findTests(test, newIdentity, deps),
    ]);
    return { test, current, target: target.filter(({ data }) => data.studentId !== student.id) };
  }));

  const occupied = results.filter(({ target }) => target.length > 0);
  if (occupied.length > 0) {
    const summary = occupied.map(({ test, target }) => `${test.label} ${target.length}건`).join(', ');
    throw new StudentMoveBlockedError(
      `새 번호에 다른 학생의 것일 수 있는 검사 기록이 있어 변경하지 않았습니다.\n(${summary})\n기록이 섞이지 않도록 다른 번호를 선택하거나 관리자에게 문의해주세요.`,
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

  const writes = results.flatMap(({ current }) => current.map(({ ref, data }) => ({
    ref,
    update: buildTestUpdate(data, oldIdentity, newIdentity),
  })));
  if (writes.length + 1 > MAX_BATCH_WRITES) {
    throw new StudentMoveBlockedError('옮길 검사 기록이 너무 많아 한 번에 안전하게 저장할 수 없습니다.\n관리자에게 문의해주세요.');
  }
  return { studentId: student.id, writes };
}

export async function commitStudentMove(plan, studentUpdate, deps) {
  const batch = deps.writeBatch(deps.db);
  batch.update(deps.doc(deps.db, 'students', plan.studentId), { ...studentUpdate, updatedAt: new Date() });
  plan.writes.forEach(({ ref, update }) => batch.update(ref, update));
  await batch.commit();
}
