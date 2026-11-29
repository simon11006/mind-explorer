// 학생 한 명의 기록을 찾고 주인을 확인하는 공용 도구. 앱의 기록은 대부분 학생 문서 ID가 아니라
// 학교·학년·반·번호로 찾으며, 문서마다 저장 위치와 자료형(숫자/문자열)이 다르다.

export const IDENTITY_KEYS = ['school', 'grade', 'class', 'number'];

// 문서 안에서 학생 정보가 있을 수 있는 곳. prefix가 빈 값이면 문서 맨 위다.
export const FLAT = { prefix: '', numberFields: ['studentNumber', 'number'] };
export const STUDENT = { prefix: 'student', numberFields: ['number'] };
export const STUDENT_INFO = { prefix: 'studentInfo', numberFields: ['number'] };
export const ALL_PLACES = [FLAT, STUDENT, STUDENT_INFO];

export class StudentMoveBlockedError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StudentMoveBlockedError';
    this.userMessage = message;
  }
}

// 4와 '4'를 같은 값으로 비교하기 위한 글자 형태. 빈 값은 ''가 된다.
export function normalize(value) {
  if (value === undefined || value === null || Number.isNaN(value)) return '';
  return String(value).trim();
}

export function normalizeIdentity(info) {
  return Object.fromEntries(IDENTITY_KEYS.map((key) => [key, normalize(info?.[key])]));
}

export function isCompleteIdentity(identity) {
  return IDENTITY_KEYS.every((key) => identity[key]);
}

export function sameIdentity(a, b) {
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

export function keepType(text, original) {
  return typeof original === 'number' && isDigits(text) ? Number(text) : text;
}

export function compositeId(identity) {
  return IDENTITY_KEYS.map((key) => identity[key]).join('_');
}

export function isCompositeId(value) {
  return typeof value === 'string' && /_[^_]+_[^_]+_\d+$/.test(value);
}

export function placeData(data, place) {
  return place.prefix ? data[place.prefix] : data;
}

export function placeMatches(data, place, identity) {
  const info = placeData(data, place);
  if (!info || typeof info !== 'object') return false;
  const number = place.numberFields.map((field) => normalize(info[field])).find(Boolean) || '';
  return sameIdentity(normalizeIdentity({ ...info, number }), identity);
}

export function identityConditions(identity, prefix, numberField) {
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

export async function queryDocs(collectionName, conditionSets, deps) {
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

// 예전 번호 변경 때 남은 다른 학생의 기록인지, 문서에 적힌 학생 문서 ID와 이름으로 확인한다.
// 이름만 다르면 개명·오타 수정일 수 있으므로, 그 이름의 다른 학생이 실제로 있을 때만 남의 기록으로 본다.
export async function belongsToAnotherStudent({ data }, student, deps) {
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
