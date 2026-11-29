// 학생 한 명의 감정·고민·AI 대화·상담 요청·배지·학습·활동 기록을 찾고, 옮길 내용을 만든다.
// 검사·상담 기록·보고서는 student-tests-move.js와 student-linked-records.js가 맡는다. 모두 읽기만 한다.
import { emotionRecordDocId } from './emotions-repository.js';
import { progressDocId } from './emotion-learning-progress.js';
import { wordProgressDocId } from './emotion-word-progress.js';
import {
  compositeId, identityConditions, isCompositeId, isCompleteIdentity, normalize, placeMatches, queryDocs,
} from './student-identity.js';

const PLACE = { prefix: '', numberFields: ['studentNumber'] };
// 이름을 모를 때 대신 저장하는 값이라 주인을 확인하는 데 쓸 수 없다.
const GENERIC_NAMES = ['', '학생', '익명'];

/*
 * owner: 주인의 ID가 있는 필드. 대부분은 학생 문서 ID나 '학교_학년_반_번호' 식별자다.
 * findBy: 'place'(네 값) | 'composite'(식별자) | 'owner'(학생 문서 ID로만)
 * docId: 문서 ID에 번호가 들어 있어 새 문서로 옮겨야 하는 기록. 옮길 필요가 없으면 null을 돌려준다.
 * bulk: 건수가 많아 나누어 저장할 수 있는 기록.
 */
export const OWNED_RECORDS = [
  {
    key: 'emotions', label: '감정 기록', collection: 'emotions', owner: ['studentId'], findBy: 'place', bulk: true,
    docId: (identity, { id, data }) => {
      const suffix = `_${data.date}`;
      // 예전 코드가 값만 옮긴 문서는 ID에 더 오래된 번호가 남아 있다. 그것도 새 번호로 맞춘다.
      const hasNumberInId = typeof data.date === 'string' && id.endsWith(suffix) && isCompositeId(id.slice(0, -suffix.length));
      return hasNumberInId ? emotionRecordDocId({ ...identity, date: data.date }) : null;
    },
  },
  { key: 'worryPosts', label: '고민 글', collection: 'worryPosts', owner: ['authorId', 'studentId'], findBy: 'place' },
  { key: 'aiChats', label: 'AI 대화', collection: 'aiChatSessions', owner: ['studentId'], findBy: 'composite' },
  { key: 'counselingRequests', label: '상담 요청', collection: 'counselingRequests', owner: ['studentId'], findBy: 'place' },
  { key: 'badges', label: '배지', collection: 'student_badges', owner: ['studentId'], findBy: 'place' },
  {
    key: 'learningProgress', label: '감정 학습', collection: 'emotionLearningProgress', owner: ['studentId'], findBy: 'place',
    mergeable: true,
    docId: (identity, { data }) => progressDocId(identity.school, identity.grade, identity.class, identity.number, data.level),
  },
  {
    key: 'wordProgress', label: '감정 단어', collection: 'emotionWordProgress', owner: ['studentId'], findBy: 'place',
    mergeable: true,
    docId: (identity) => wordProgressDocId(identity.school, identity.grade, identity.class, identity.number),
  },
  {
    key: 'activities', label: '일일 활동', collection: 'studentDailyActivities', owner: ['studentId'], findBy: 'owner',
    bulk: true, textValues: true,
  },
];

export function storedNames(data) {
  return [data.studentName, data.authorName].map(normalize).filter((name) => !GENERIC_NAMES.includes(name));
}

function ownerIdOf(type, data) {
  return type.owner.map((field) => normalize(data[field])).find(Boolean) || '';
}

function locationConditions(type, identity) {
  if (type.findBy === 'owner' || !isCompleteIdentity(identity)) return [];
  if (type.findBy === 'composite') return [['studentId', compositeId(identity)]].map((condition) => [condition]);
  return identityConditions(identity, PLACE.prefix, PLACE.numberFields[0]);
}

function isAt(type, data, identity) {
  if (type.findBy === 'owner' || !isCompleteIdentity(identity)) return false;
  if (type.findBy === 'composite') return data.studentId === compositeId(identity);
  return placeMatches(data, PLACE, identity);
}

/*
 * 기록의 주인을 판단한다.
 *  - 'own': 학생 문서 ID(또는 옮길 때 남긴 movedStudentId)가 본인이거나, 네 값과 이름이 모두 같다.
 *  - 'attached': 네 값은 같고 이름이 없거나, 지금 그 이름을 쓰는 다른 학생이 없다(개명 전 이름일 수 있다).
 *  - 'other': 다른 학생의 ID나 이름이 적혀 있거나, 네 값이 다르다.
 */
function createClassifier(student, identity, deps) {
  const usedByOthers = new Map();
  const isOthersName = (name) => {
    if (!usedByOthers.has(name)) {
      usedByOthers.set(name, queryDocs('students', [[['school', identity.school], ['name', name]]], deps)
        .then((found) => found.some(({ id }) => id !== student.id)));
    }
    return usedByOthers.get(name);
  };

  return async (type, { data }) => {
    if (data.movedStudentId) return data.movedStudentId === student.id ? 'own' : 'other';
    const ownerId = ownerIdOf(type, data);
    if (ownerId === student.id) return 'own';
    if (data.isTeacherPost || !isAt(type, data, identity)) return 'other';
    if (ownerId && ownerId !== compositeId(identity)) return 'other';

    const names = storedNames(data);
    if (names.length > 0 && names.every((name) => name === normalize(student.name))) return 'own';
    for (const name of names) {
      if (name !== normalize(student.name) && await isOthersName(name)) return 'other';
    }
    return 'attached';
  };
}

// 이 학생의 기록을 찾는다. 반환: [{ type, found: [{ id, ref, data, relation }] }]
export async function findOwnedRecords(student, identity, deps, types = OWNED_RECORDS) {
  const classify = createClassifier(student, identity, deps);
  return Promise.all(types.map(async (type) => {
    const byOwner = [...type.owner, 'movedStudentId'].map((field) => [[field, student.id]]);
    const docs = await queryDocs(type.collection, [...locationConditions(type, identity), ...byOwner], deps);
    const found = [];
    for (const record of docs) found.push({ ...record, relation: await classify(type, record) });
    return { type, found };
  }));
}

function changedFields(type, record, student, newInfo, newIdentity) {
  const { data, relation } = record;
  const next = {};
  for (const [field, key] of [['school', 'school'], ['grade', 'grade'], ['class', 'class'], ['studentNumber', 'number']]) {
    if (data[field] === undefined) continue;
    // 학생 화면은 학생 문서와 자료형까지 같은 값으로 찾는다. 일일 활동만 항상 글자로 저장한다.
    next[field] = type.textValues || key === 'school' ? newIdentity[key] : newInfo[key];
  }
  if (isCompositeId(data.studentId)) next.studentId = compositeId(newIdentity);
  if (isCompositeId(data.authorId)) next.authorId = student.id;
  if (relation === 'own') {
    const ownsById = ownerIdOf(type, data) === student.id;
    for (const field of ['studentName', 'authorName']) {
      const same = normalize(data[field]) && normalize(data[field]) === normalize(student.name);
      if (same || (ownsById && field === 'authorName' && data[field] !== undefined)) next[field] = newInfo.name;
    }
  }
  return Object.fromEntries(Object.entries(next).filter(([field, value]) => value !== data[field]));
}

function mergeProgress(first, second) {
  const merged = { ...first, ...second };
  if (first.words || second.words) merged.words = { ...first.words, ...second.words };
  return merged;
}

/*
 * 옮길(또는 이름을 바꿀) 내용을 만든다.
 * 반환: { writes, bulk: [[쓰기, ...]], occupied: [{ label, count }], leftCount }
 *  - writes: 학생 문서와 함께 한 번에 저장한다.
 *  - bulk: 나누어 저장할 수 있다. 안쪽 배열(새 문서 저장 + 예전 문서 삭제)은 반드시 함께 저장한다.
 *  - occupied: 새 번호에 있는, 본인 것으로 확인되지 않은 기록. 하나라도 있으면 옮기면 안 된다.
 *  - leftCount: 다른 학생의 것으로 보여 예전 번호에 그대로 두는 기록 수.
 */
export async function planOwnedRecords(
  student, newInfo, oldIdentity, newIdentity, deps,
  { types = OWNED_RECORDS, relations = ['own', 'attached'] } = {},
) {
  const moved = compositeId(oldIdentity) !== compositeId(newIdentity);
  const current = await findOwnedRecords(student, oldIdentity, deps, types);
  const plans = await Promise.all(current.map(async ({ type, found }) => {
    const movable = found.filter(({ relation }) => relations.includes(relation) && (moved || relation === 'own'));
    const movableIds = new Set(movable.map(({ id }) => id));
    const occupiedIds = new Set();
    const left = found.filter(({ data, relation }) => (
      relation === 'other' && isAt(type, data, oldIdentity) && type.key !== 'worryPosts'
    ));

    if (moved) {
      const target = await queryDocs(type.collection, locationConditions(type, newIdentity), deps);
      target.forEach(({ id, data }) => {
        if (movableIds.has(id) || data.isTeacherPost) return;
        // 고민 글은 작성자 ID로 구분되므로, 다른 작성자가 분명한 글과는 섞이지 않는다.
        const ownerId = ownerIdOf(type, data);
        if (type.key === 'worryPosts' && ownerId && !isCompositeId(ownerId)) return;
        occupiedIds.add(id);
      });
    }

    const groups = new Map();
    for (const record of movable) {
      let targetId = type.docId?.(newIdentity, record) || record.id;
      if (targetId !== record.id && !type.mergeable) {
        const existing = movableIds.has(targetId) || groups.has(targetId)
          || (await deps.getDoc(deps.doc(deps.db, type.collection, targetId))).exists();
        if (existing) targetId = `${targetId}_${student.id}`;
        if (groups.has(targetId)) targetId = record.id;
      } else if (targetId !== record.id && !movableIds.has(targetId) && !groups.has(targetId)) {
        const existing = await deps.getDoc(deps.doc(deps.db, type.collection, targetId));
        if (existing.exists()) {
          if (moved) occupiedIds.add(targetId);
          else targetId = record.id;
        }
      }
      groups.set(targetId, [...(groups.get(targetId) || []), record]);
    }

    const units = [];
    for (const [targetId, sources] of groups) {
      const updates = sources.map((record) => {
        const fields = changedFields(type, record, student, newInfo, newIdentity);
        const changes = Object.keys(fields).length > 0 || record.id !== targetId;
        // 나누어 저장하다 멈춰도 다시 저장할 때 본인 기록임을 알 수 있게 표시한다.
        return changes && moved ? { ...fields, movedStudentId: student.id } : fields;
      });
      if (sources.length === 1 && sources[0].id === targetId) {
        if (Object.keys(updates[0]).length > 0) units.push([{ kind: 'update', ref: sources[0].ref, data: updates[0] }]);
        continue;
      }
      const data = sources
        .map((record, index) => ({ ...record.data, ...updates[index] }))
        .reduce(mergeProgress);
      units.push([
        { kind: 'set', ref: deps.doc(deps.db, type.collection, targetId), data },
        ...sources.filter(({ id }) => id !== targetId).map(({ ref }) => ({ kind: 'delete', ref })),
      ]);
    }
    return { type, units, occupied: { label: type.label, count: occupiedIds.size }, left: left.length };
  }));

  return {
    writes: plans.filter(({ type }) => !type.bulk).flatMap(({ units }) => units.flat()),
    bulk: plans.filter(({ type }) => type.bulk).flatMap(({ units }) => units),
    occupied: plans.map(({ occupied }) => occupied).filter(({ count }) => count > 0),
    leftCount: plans.reduce((sum, { left }) => sum + left, 0),
  };
}
