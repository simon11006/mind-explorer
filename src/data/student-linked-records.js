// 학생 정보가 바뀔 때 함께 옮길 상담 기록과 교사용 보고서를 찾는다. 모두 읽기만 하고 쓸 내용을 돌려준다.
// 쓰기 형식: { kind: 'update' | 'set' | 'delete', ref, data }
import { REPORT_CACHE_COLLECTIONS, comprehensiveReportId } from './report-cache-repository.js';
import {
  IDENTITY_KEYS, STUDENT_INFO, StudentMoveBlockedError, belongsToAnotherStudent, compositeId, identityConditions,
  isCompleteIdentity, isCompositeId, keepType, normalize, placeMatches, queryDocs, sameIdentity,
} from './student-identity.js';

const COUNSELING = 'counselingRecords';
const PERSONALITY_REPORTS = 'personalityTeacherReports';
const RELATIONSHIP_REPORTS = 'relationshipTeacherReports';

/*
 * 상담 기록은 작년 같은 반·같은 번호 학생의 기록이 함께 있을 수 있다. 그래서 네 값에 더해
 * 학생 문서 ID나 저장된 이름까지 맞아야 본인 기록으로 본다. 아니면 그대로 두고 이름도 바꾸지 않는다.
 */
export async function isOwnCounseling({ data }, student, oldIdentity, deps) {
  if (data.studentId === student.id) return true;
  if (normalize(data.studentName) !== normalize(student.name)) return false;
  if (!placeMatches(data, { prefix: '', numberFields: ['studentNumber'] }, oldIdentity)) return false;
  if (isCompositeId(data.studentId)) return data.studentId === compositeId(oldIdentity);
  return !await belongsToAnotherStudent({ data }, student, deps);
}

// 반환: { writes, occupied: 새 번호에 있는, 본인 것으로 확인되지 않은 기록 수, left: 예전 번호에 그대로 두는 기록 수 }
export async function planCounselingMove(student, newName, oldIdentity, newIdentity, deps) {
  const conditions = (identity) => (
    isCompleteIdentity(identity) ? identityConditions(identity, '', 'studentNumber') : []
  );
  const found = await queryDocs(COUNSELING, [...conditions(oldIdentity), [['studentId', student.id]]], deps);
  const writes = [];
  let left = 0;
  for (const record of found) {
    if (!await isOwnCounseling(record, student, oldIdentity, deps)) {
      left += 1;
      continue;
    }
    const { data } = record;
    writes.push({
      kind: 'update',
      ref: record.ref,
      data: {
        school: newIdentity.school,
        grade: keepType(newIdentity.grade, data.grade),
        class: keepType(newIdentity.class, data.class),
        studentNumber: keepType(newIdentity.number, data.studentNumber),
        studentName: newName,
        studentId: student.id,
      },
    });
  }

  if (sameIdentity(oldIdentity, newIdentity)) return { writes, occupied: 0, left };
  const target = await queryDocs(COUNSELING, conditions(newIdentity), deps);
  return { writes, occupied: target.filter(({ data }) => data.studentId !== student.id).length, left };
}

async function readDoc(collectionName, id, deps) {
  const ref = deps.doc(deps.db, collectionName, id);
  const snapshot = await deps.getDoc(ref);
  return { ref, data: snapshot.exists() ? snapshot.data() : null };
}

// 문서 ID에 학생 번호가 든 보고서는 이름을 바꿀 수 없어, 새 문서로 옮기고 예전 문서를 지운다.
function withNewIdentity(data, oldIdentity, newIdentity) {
  const next = { ...data };
  if (placeMatches(data, STUDENT_INFO, oldIdentity)) {
    const info = data.studentInfo;
    next.studentInfo = {
      ...info,
      ...Object.fromEntries(IDENTITY_KEYS.map((key) => [key, keepType(newIdentity[key], info[key])])),
    };
  }
  if (normalize(data.studentNumber) === oldIdentity.number) {
    next.studentNumber = keepType(newIdentity.number, data.studentNumber);
  }
  return next;
}

function moveWrites(source, target, oldIdentity, newIdentity) {
  return [
    { kind: 'set', ref: target.ref, data: withNewIdentity(source.data, oldIdentity, newIdentity) },
    { kind: 'delete', ref: source.ref },
  ];
}

async function planComprehensiveReport(student, oldIdentity, newIdentity, deps) {
  const oldId = comprehensiveReportId(oldIdentity);
  const newId = comprehensiveReportId(newIdentity);
  if (oldId === newId) return { writes: [], occupied: 0 };

  const collectionName = REPORT_CACHE_COLLECTIONS.comprehensiveReport;
  const [source, target] = await Promise.all([
    readDoc(collectionName, oldId, deps), readDoc(collectionName, newId, deps),
  ]);
  // 종합보고서에는 주인을 알 수 있는 값이 없어, 새 번호에 이미 있으면 남의 것일 수 있다.
  if (target.data) return { writes: [], occupied: 1 };
  if (!source.data) return { writes: [], occupied: 0 };
  if (await belongsToAnotherStudent(source, student, deps)) {
    throw new StudentMoveBlockedError(
      '지금 번호에 다른 학생의 것일 수 있는 종합보고서가 있어 변경하지 않았습니다.\n기록이 섞이지 않도록 관리자에게 문의해주세요.',
    );
  }
  return { writes: moveWrites(source, target, oldIdentity, newIdentity), occupied: 0 };
}

function analysisReportPrefix(identity) {
  return comprehensiveReportId(identity).replace(/^comprehensive_/, '');
}

// SCT·HTP 보고서의 문서 ID에는 검사 ID도 들어 있어 다른 학생 것과 겹치지 않는다.
export async function planAnalysisReports(movedTests, oldIdentity, newIdentity, deps) {
  const [oldPrefix, newPrefix] = [analysisReportPrefix(oldIdentity), analysisReportPrefix(newIdentity)];
  if (oldPrefix === newPrefix) return [];

  const collectionName = REPORT_CACHE_COLLECTIONS.aiAnalysis;
  const plans = await Promise.all(['sct', 'htp'].flatMap((type) => (
    (movedTests[type] || []).map(async ({ id }) => {
      const [source, target] = await Promise.all([
        readDoc(collectionName, `${oldPrefix}_${id}_${type}`, deps),
        readDoc(collectionName, `${newPrefix}_${id}_${type}`, deps),
      ]);
      return source.data && !target.data ? moveWrites(source, target, oldIdentity, newIdentity) : [];
    })
  )));
  return plans.flat();
}

// 성격돋보기 보고서는 검사 ID로 열리지만, 목록에서 '생성됨'을 표시할 때 학생 정보도 비교한다.
async function planPersonalityReports(movedTests, oldIdentity, newIdentity, deps) {
  const tests = movedTests.personality || [];
  if (tests.length === 0) return [];
  const reports = await queryDocs(PERSONALITY_REPORTS, tests.map(({ id }) => [['personalityResultId', id]]), deps);
  return reports
    .filter(({ data }) => placeMatches(data, STUDENT_INFO, oldIdentity))
    .map(({ ref, data }) => ({
      kind: 'update',
      ref,
      data: Object.fromEntries(IDENTITY_KEYS.map((key) => (
        [`studentInfo.${key}`, keepType(newIdentity[key], data.studentInfo[key])]
      ))),
    }));
}

// movedTests: { sct: [{ id }], htp: [...], personality: [...] } — 함께 옮길 검사 문서
export async function planReportMove(student, oldIdentity, newIdentity, movedTests, deps) {
  const [comprehensive, analysis, personality] = await Promise.all([
    planComprehensiveReport(student, oldIdentity, newIdentity, deps),
    planAnalysisReports(movedTests, oldIdentity, newIdentity, deps),
    planPersonalityReports(movedTests, oldIdentity, newIdentity, deps),
  ]);
  return {
    writes: [...comprehensive.writes, ...analysis, ...personality],
    occupied: comprehensive.occupied,
  };
}

/*
 * 교우관계 월별 순위는 { 주제: { 번호: 순위 } }로 저장되어, 그대로 두면 그 번호의 다음 학생과 비교된다.
 * 같은 반에서 번호만 바뀌면 순위도 옮기고, 반이 바뀌거나 삭제하면(newIdentity가 null) 그 번호의 순위를 뺀다.
 */
export async function planRankingChange(oldIdentity, newIdentity, deps) {
  if (!isCompleteIdentity(oldIdentity)) return [];
  const sameClass = newIdentity && ['school', 'grade', 'class'].every((key) => oldIdentity[key] === newIdentity[key]);
  const docs = await queryDocs('relationship_rankings', [[['school', oldIdentity.school]]], deps);
  return docs
    .filter(({ data }) => normalize(data.grade) === oldIdentity.grade && normalize(data.class) === oldIdentity.class)
    .flatMap(({ ref, data }) => {
      let changed = false;
      const rankings = Object.fromEntries(Object.entries(data.rankings || {}).map(([topic, ranks]) => {
        const next = { ...ranks };
        const rank = next[oldIdentity.number];
        delete next[oldIdentity.number];
        if (sameClass) {
          delete next[newIdentity.number];
          if (rank !== undefined) next[newIdentity.number] = rank;
        }
        changed = changed || JSON.stringify(next) !== JSON.stringify(ranks);
        return [topic, next];
      }));
      return changed ? [{ kind: 'update', ref, data: { rankings } }] : [];
    });
}

// 학생을 삭제할 때 함께 지울 종합보고서. 없으면 null.
export async function findComprehensiveReport(identity, deps) {
  const report = await readDoc(
    REPORT_CACHE_COLLECTIONS.comprehensiveReport, comprehensiveReportId(identity), deps,
  );
  return report.data ? report : null;
}

// 삭제할 검사와 연결된 교사용 보고서.
export async function findTestReports(tests, identity, deps) {
  const prefix = analysisReportPrefix(identity);
  const analysis = await Promise.all(['sct', 'htp'].flatMap((type) => (
    (tests[type] || []).map(({ id }) => readDoc(REPORT_CACHE_COLLECTIONS.aiAnalysis, `${prefix}_${id}_${type}`, deps))
  )));
  const linked = await Promise.all([
    [PERSONALITY_REPORTS, 'personalityResultId', tests.personality],
    [RELATIONSHIP_REPORTS, 'relationshipResultId', tests.relationship],
  ].map(([collectionName, field, found = []]) => (
    queryDocs(collectionName, found.map(({ id }) => [[field, id]]), deps)
  )));
  return [...analysis.filter(({ data }) => data), ...linked.flat()];
}

// 화면에 임시로 둔 보고서는 학생 번호로 구분한다. 번호가 바뀌거나 비면 다른 학생에게 보일 수 있어 비운다.
export function clearReportCaches(target = typeof window === 'undefined' ? undefined : window) {
  ['OverviewModule', 'SCTModule', 'HTPModule'].forEach((name) => {
    if (target?.[name]?.state?.aiResults) target[name].state.aiResults = {};
  });
  if (target?.TestsState?.aiResults) target.TestsState.aiResults = {};
}
