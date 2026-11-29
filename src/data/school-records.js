// 학교 하나의 모든 기록을 찾아 이름을 바꾸거나 삭제한다. 교사(학급) 삭제도 같은 목록을 쓴다.
// 먼저 모두 읽고, 하나라도 조회하지 못하면 아무것도 바꾸지 않는다.
import { REPORT_CACHE_COLLECTIONS, comprehensiveReportId } from './report-cache-repository.js';
import { planSharedClassChange } from './shared-ai-key-repository.js';
import { StudentMoveBlockedError, normalize } from './student-identity.js';

const MAX_BATCH_WRITES = 450;
const READ_CHUNK = 100;
const IN_LIMIT = 30; // Firestore 'in' 조건의 최대 개수
const TEST_FIELDS = ['school', 'student.school', 'studentInfo.school'];

// 학교 이름이 있는 필드. 검사마다 위치가 다르다.
const SCHOOL_FIELDS = {
  emotions: ['school'],
  worryPosts: ['school'],
  counselingRecords: ['school'],
  counselingRequests: ['school'],
  student_badges: ['school'],
  emotionLearningProgress: ['school'],
  emotionWordProgress: ['school'],
  studentDailyActivities: ['school'],
  personalityTeacherReports: ['studentInfo.school'],
  [REPORT_CACHE_COLLECTIONS.comprehensiveReport]: ['studentInfo.school'],
  [REPORT_CACHE_COLLECTIONS.aiAnalysis]: ['studentInfo.school'],
  classSettings: ['school'],
  classMissions: ['school'],
  relationship_ai_analysis: ['school'],
  relationship_rankings: ['school'],
  explorer_ranking_snapshots: ['school'],
  sct_tests: TEST_FIELDS,
  htp_tests: TEST_FIELDS,
  pitr_tests: TEST_FIELDS,
  kfd_tests: TEST_FIELDS,
  personalityResults: TEST_FIELDS,
  relationshipResults: TEST_FIELDS,
  students: ['school'],
  teachers: ['school'],
};

// 학교 단위 설정은 학급을 삭제해도 지우지 않는다.
const CLASS_LEVEL = ['classSettings', 'classMissions', 'relationship_ai_analysis', 'relationship_rankings', 'explorer_ranking_snapshots'];

// 문서 ID로 찾거나 저장하므로, 학교 이름이 바뀌면 문서 ID도 바꿔야 하는 기록.
const ID_HAS_SCHOOL = [
  'emotions', 'emotionLearningProgress', 'emotionWordProgress', 'classSettings', 'relationship_ai_analysis',
  'relationship_rankings', 'explorer_ranking_snapshots',
  REPORT_CACHE_COLLECTIONS.comprehensiveReport, REPORT_CACHE_COLLECTIONS.aiAnalysis,
];

const sanitize = (value) => String(value ?? '').replace(/[^a-zA-Z0-9가-힣]/g, '');

function toRecord(collection, docSnap) {
  return { collection, id: docSnap.id, ref: docSnap.ref, data: docSnap.data() };
}

async function inChunks(items, size, work) {
  const results = [];
  for (let i = 0; i < items.length; i += size) results.push(...await work(items.slice(i, i + size)));
  return results;
}

async function queryRecords(collection, conditions, deps) {
  const snapshot = await deps.getDocs(deps.query(
    deps.collection(deps.db, collection),
    ...conditions.map(([field, op, value]) => deps.where(field, op, value)),
  ));
  return snapshot.docs.map((docSnap) => toRecord(collection, docSnap));
}

async function readExisting(collection, ids, deps) {
  return inChunks(ids, READ_CHUNK, async (chunk) => {
    const snapshots = await Promise.all(chunk.map((id) => deps.getDoc(deps.doc(deps.db, collection, id))));
    return snapshots.filter((snapshot) => snapshot.exists())
      .map((snapshot) => ({ collection, id: snapshot.id, ref: deps.doc(deps.db, collection, snapshot.id), data: snapshot.data() }));
  });
}

function uniqueRecords(records) {
  return [...new Map(records.map((record) => [record.ref.path, record])).values()];
}

// '학교_학년_반_번호' 식별자인지. '한국초'를 찾을 때 '한국초등_4_1_3'은 해당하지 않는다.
function isIdentifierOf(value, school) {
  return typeof value === 'string' && value.startsWith(`${school}_`)
    && /^[^_]+_[^_]+_[^_]+$/.test(value.slice(school.length + 1));
}

async function loadBySchool(school, deps) {
  const direct = await Promise.all(Object.entries(SCHOOL_FIELDS).flatMap(([collection, fields]) => (
    fields.map((field) => queryRecords(collection, [[field, '==', school]], deps))
  )));
  // AI 대화에는 학교 필드가 없고 식별자만 있다.
  const chats = await queryRecords('aiChatSessions', [
    ['studentId', '>=', `${school}_`], ['studentId', '<=', `${school}_`],
  ], deps);
  return uniqueRecords([...direct.flat(), ...chats.filter(({ data }) => isIdentifierOf(data.studentId, school))]);
}

const idsOf = (records, collection) => records.filter((record) => record.collection === collection).map(({ id }) => id);

// 학교 필드가 없어, 학생이나 검사로만 찾을 수 있는 보고서.
async function loadLinkedReports(records, deps) {
  const reportIds = records.filter(({ collection }) => collection === 'students')
    .map(({ data }) => comprehensiveReportId(data)).filter(Boolean);
  const analysisIds = ['sct', 'htp'].flatMap((type) => records
    .filter(({ collection }) => collection === `${type}_tests`)
    .flatMap(({ id, data }) => [data.student, data.studentInfo, { ...data, number: data.studentNumber ?? data.number }]
      .map((info) => comprehensiveReportId(info || {}))
      .filter(Boolean)
      .map((reportId) => `${reportId.replace(/^comprehensive_/, '')}_${id}_${type}`)));
  const byResult = (collection, field, resultCollection) => (
    inChunks(idsOf(records, resultCollection), IN_LIMIT, (ids) => queryRecords(collection, [[field, 'in', ids]], deps))
  );
  return (await Promise.all([
    readExisting(REPORT_CACHE_COLLECTIONS.comprehensiveReport, [...new Set(reportIds)], deps),
    readExisting(REPORT_CACHE_COLLECTIONS.aiAnalysis, [...new Set(analysisIds)], deps),
    byResult('personalityTeacherReports', 'personalityResultId', 'personalityResults'),
    byResult('relationshipTeacherReports', 'relationshipResultId', 'relationshipResults'),
  ])).flat();
}

/*
 * 저장 순서: 다른 기록으로 찾아야 하는 보고서가 가장 먼저, 검사가 그다음, 학생과 교사가 마지막이다.
 * 중간에 실패해도 남은 기록을 다시 찾을 수 있다.
 */
const LAST = ['sct_tests', 'htp_tests', 'pitr_tests', 'kfd_tests', 'personalityResults', 'relationshipResults', 'students', 'teachers'];

async function withReports(records, deps) {
  const reports = await loadLinkedReports(records, deps);
  return uniqueRecords([...reports, ...records])
    .sort((a, b) => LAST.indexOf(a.collection) - LAST.indexOf(b.collection));
}

// units: [[쓰기, ...]] — 안쪽 배열은 반드시 함께 저장한다.
async function commitUnits(units, deps) {
  const batches = [];
  for (const unit of units) {
    const current = batches[batches.length - 1];
    if (current && current.length + unit.length <= MAX_BATCH_WRITES) current.push(...unit);
    else batches.push([...unit]);
  }
  for (const writes of batches) {
    const batch = deps.writeBatch(deps.db);
    writes.forEach(({ kind, ref, data }) => {
      if (kind === 'delete') batch.delete(ref);
      else batch[kind](ref, data);
    });
    await batch.commit();
  }
}

function countByCollection(records) {
  return records.reduce((counts, { collection }) => ({ ...counts, [collection]: (counts[collection] || 0) + 1 }), {});
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
}

// school 값과 식별자만 바꾼다. 글 내용과 날짜(Timestamp)는 그대로 둔다.
function replaceSchool(value, from, to, key = '') {
  if (typeof value === 'string') {
    if (key === 'school' && value === from) return to;
    return isIdentifierOf(value, from) ? `${to}${value.slice(from.length)}` : value;
  }
  if (Array.isArray(value)) return value.map((item) => replaceSchool(item, from, to));
  if (!isPlainObject(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([field, item]) => (
    [replaceSchool(field, from, to), replaceSchool(item, from, to, field)]
  )));
}

function renamedId({ collection, id }, from, to) {
  if (!ID_HAS_SCHOOL.includes(collection)) return id;
  const lead = collection === REPORT_CACHE_COLLECTIONS.comprehensiveReport ? 'comprehensive_' : '';
  // 감정 기록만 학교 이름을 그대로 쓰고, 나머지는 특수문자를 뺀 이름을 쓴다.
  const clean = collection === 'emotions' ? (value) => value : sanitize;
  const prefix = `${lead}${clean(from)}_`;
  return id.startsWith(prefix) ? `${lead}${clean(to)}_${id.slice(prefix.length)}` : id;
}

export async function renameSchoolRecords(fromName, toName, deps) {
  const from = normalize(fromName);
  const to = normalize(toName);
  if (!from || !to || from === to) throw new StudentMoveBlockedError('바꿀 학교 이름을 확인해주세요.');

  // 나누어 저장하다 멈췄을 때, 새 이름에 있는 기록이 이 작업에서 옮긴 것임을 알기 위한 표시.
  const progressRef = deps.doc(deps.db, 'system', `schoolRename_${sanitize(from)}`);
  const progress = await deps.getDoc(progressRef);
  const pending = progress.exists() && progress.data().from === from ? progress.data().to : null;
  if (pending && pending !== to) {
    throw new StudentMoveBlockedError(`이전에 '${pending}'(으)로 바꾸던 작업이 끝나지 않았습니다.\n먼저 '${pending}'(으)로 다시 변경해주세요.`);
  }

  if (!pending) {
    const target = await loadBySchool(to, deps);
    if (target.some(({ collection }) => collection === 'students' || collection === 'teachers')) {
      throw new StudentMoveBlockedError(`'${to}' 학교가 이미 있어 변경하지 않았습니다.\n두 학교의 기록이 섞이지 않도록 다른 이름을 입력해주세요.`);
    }
    if (target.length > 0) {
      throw new StudentMoveBlockedError(`'${to}' 이름으로 저장된 예전 기록 ${target.length}건이 남아 있어 변경하지 않았습니다.`);
    }
  }

  const records = await withReports(await loadBySchool(from, deps), deps);
  const usedPaths = new Set(records.map(({ ref }) => ref.path));
  const moves = records.map((record) => ({ record, newId: renamedId(record, from, to) }));
  const collisions = new Set();
  for (const collection of ID_HAS_SCHOOL) {
    const newIds = moves.filter(({ record, newId }) => record.collection === collection && newId !== record.id)
      .map(({ newId }) => newId);
    newIds.filter((id) => usedPaths.has(deps.doc(deps.db, collection, id).path))
      .forEach((id) => collisions.add(`${collection}/${id}`));
    (await readExisting(collection, newIds, deps)).forEach(({ ref }) => collisions.add(ref.path));
  }
  // 감정 기록은 필드로도 찾을 수 있어 ID가 겹치면 예전 ID를 그대로 쓴다. 나머지는 덮어쓰지 않고 막는다.
  if ([...collisions].some((path) => !path.startsWith('emotions/'))) {
    throw new StudentMoveBlockedError(`'${to}' 이름으로 저장된 예전 기록이 남아 있어 변경하지 않았습니다.`);
  }

  const units = moves.map(({ record, newId }) => {
    const data = replaceSchool(record.data, from, to);
    if (newId === record.id || collisions.has(`${record.collection}/${newId}`)) {
      const changes = Object.fromEntries(Object.entries(data).filter(([field, value]) => (
        JSON.stringify(value) !== JSON.stringify(record.data[field])
      )));
      return Object.keys(changes).length > 0 ? [{ kind: 'update', ref: record.ref, data: changes }] : [];
    }
    return [
      { kind: 'set', ref: deps.doc(deps.db, record.collection, newId), data },
      { kind: 'delete', ref: record.ref },
    ];
  });
  if (units.length === 0) {
    if (pending) await commitUnits([[{ kind: 'delete', ref: progressRef }]], deps);
    return {};
  }

  const sharedClassWrites = await planSharedClassChange(from, to, deps);
  await deps.setDoc(progressRef, { from, to });
  // 마지막 교사·학생 문서와 함께 지워, 중간에 멈추면 표시가 남게 한다.
  units[units.length - 1].push(...sharedClassWrites, { kind: 'delete', ref: progressRef });
  await commitUnits(units, deps);
  return countByCollection(records);
}

export async function deleteSchoolRecords(schoolName, deps) {
  const school = normalize(schoolName);
  if (!school) throw new StudentMoveBlockedError('삭제할 학교 이름을 확인해주세요.');
  const records = await withReports(await loadBySchool(school, deps), deps);

  // 다른 학교 글에 남긴 이 학교 교사의 댓글도 지운다.
  const teacherIds = new Set(records.filter(({ collection }) => collection === 'teachers')
    .map(({ data }) => normalize(data.id)).filter(Boolean));
  const deletedPaths = new Set(records.map(({ ref }) => ref.path));
  const posts = teacherIds.size > 0 ? await queryRecords('worryPosts', [], deps) : [];
  let comments = 0;
  const commentUnits = posts.filter(({ ref }) => !deletedPaths.has(ref.path)).flatMap(({ ref, data }) => {
    if (!Array.isArray(data.comments)) return [];
    const kept = data.comments.filter((comment) => !teacherIds.has(normalize(comment?.authorId)));
    if (kept.length === data.comments.length) return [];
    comments += data.comments.length - kept.length;
    return [[{ kind: 'update', ref, data: { comments: kept } }]];
  });

  // 남겨 두면 나중에 같은 이름으로 만든 학교가 관리자 API에 자동으로 연결된다.
  const sharedClassWrites = await planSharedClassChange(school, null, deps);
  await commitUnits([
    ...commentUnits,
    ...(sharedClassWrites.length > 0 ? [sharedClassWrites] : []),
    ...records.map(({ ref }) => [{ kind: 'delete', ref }]),
  ], deps);
  return { ...countByCollection(records), comments };
}

function classKey(grade, cls, number) {
  const parts = [grade, cls, number].map((value) => parseInt(value, 10));
  return parts.every(Number.isFinite) ? parts.join('-') : null;
}

function recordClassKey(data) {
  const info = data.student || data.studentInfo || data;
  return classKey(
    info.grade ?? data.grade, info.class ?? data.class,
    info.number ?? info.studentNumber ?? data.number ?? data.studentNumber,
  );
}

// 교사 한 명과 담당 학급 학생들의 기록을 모두 삭제한다.
export async function deleteTeacherClassRecords(teacher, targetStudents, deps) {
  const studentIds = new Set(targetStudents.map(({ docId }) => String(docId)));
  const keys = new Set(targetStudents.map((student) => classKey(student.grade, student.class, student.number)).filter(Boolean));
  const teacherId = normalize(teacher.id);
  const inSchool = normalize(teacher.school) ? await loadBySchool(teacher.school, deps) : [];

  const mine = inSchool.filter(({ collection, id, data }) => {
    if (collection === 'students') return studentIds.has(id);
    if (collection === 'teachers' || CLASS_LEVEL.includes(collection)) return false;
    if (collection === 'worryPosts') {
      return studentIds.has(String(data.authorId)) || (teacherId && normalize(data.authorId) === teacherId);
    }
    if (collection === 'counselingRecords' && teacherId && normalize(data.teacherId) === teacherId) return true;
    if (collection === 'aiChatSessions') return keys.has(classKey(...data.studentId.split('_').slice(-3)));
    const key = recordClassKey(data);
    return key !== null && keys.has(key);
  });

  const teacherRef = deps.doc(deps.db, 'teachers', teacher.docId);
  const records = (await withReports(mine, deps)).filter(({ ref }) => ref.path !== teacherRef.path);
  await commitUnits([...records.map(({ ref }) => [{ kind: 'delete', ref }]), [{ kind: 'delete', ref: teacherRef }]], deps);
  return countByCollection(records);
}
