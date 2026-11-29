import { describe, expect, it, vi } from 'vitest';
import {
  fetchBatchStudentEmotions,
  fetchBatchStudentTests,
} from '../../src/data/student-batch-repository.js';

// Firestore QuerySnapshot 흉내: size / forEach / docs 지원.
function snap(docs) {
  const arr = docs.map((d) => ({ id: d.id, data: () => d.data }));
  return { size: arr.length, docs: arr, forEach: (cb) => arr.forEach(cb) };
}

// getDocs를 컬렉션명으로 라우팅(숫자→문자열 폴백이 같은 컬렉션 큐에서 순서대로 소비됨).
function fakeDeps(byCollection = {}) {
  const queues = {};
  for (const [k, v] of Object.entries(byCollection)) queues[k] = [...v];
  return {
    db: { name: 'db' },
    collection: vi.fn((db, name) => ({ kind: 'collection', name })),
    query: vi.fn((ref, ...conds) => ({ ref, conds })),
    where: vi.fn((f, o, v) => ({ f, o, v })),
    orderBy: vi.fn((f, d) => ({ orderBy: f, d })),
    limit: vi.fn((n) => ({ limit: n })),
    getDocs: vi.fn(async (q) => {
      const name = q?.ref?.name;
      const queue = queues[name];
      return (queue && queue.shift()) || snap([]);
    }),
  };
}

const student = (over = {}) => ({
  id: 'doc1',
  number: 1,
  school: '한국초',
  grade: 4,
  class: 1,
  name: '권율',
  ...over,
});

describe('student-batch-repository: fetchBatchStudentEmotions', () => {
  it('returns {} for empty students without touching Firestore', async () => {
    const deps = fakeDeps();
    expect(await fetchBatchStudentEmotions([], deps)).toEqual({});
    expect(deps.getDocs).not.toHaveBeenCalled();
  });

  it('counts and keeps the most recent emotion (numeric search)', async () => {
    const deps = fakeDeps({
      emotions: [snap([
        { id: 'e1', data: { studentNumber: 1, emotion: '행복해', date: '2026-06-20' } },
        { id: 'e2', data: { studentNumber: 1, emotion: '슬퍼', date: '2026-06-18' } },
      ])],
    });

    const result = await fetchBatchStudentEmotions([student()], deps);

    expect(result.doc1.totalCount).toBe(2);
    expect(result.doc1.recent.emotion).toBe('행복해'); // 첫 매칭(쿼리 date desc)
    expect(result.doc1.lastDate).toBe('2026-06-20');
    expect(deps.getDocs).toHaveBeenCalledTimes(1); // 폴백 없음
    expect(deps.where).toHaveBeenCalledWith('grade', '==', 4);
  });

  it('falls back to string search when numeric returns nothing', async () => {
    const deps = fakeDeps({
      emotions: [
        snap([]), // 숫자 검색 0건
        snap([{ id: 'e1', data: { number: 1, emotion: '편안해', date: '2026-06-19' } }]),
      ],
    });

    const result = await fetchBatchStudentEmotions([student()], deps);

    expect(deps.getDocs).toHaveBeenCalledTimes(2);
    expect(deps.where).toHaveBeenCalledWith('grade', '==', '4'); // 문자열 재시도
    expect(result.doc1.totalCount).toBe(1);
    expect(result.doc1.recent.emotion).toBe('편안해');
  });

  it('initializes unmatched students to zero counts', async () => {
    const deps = fakeDeps({
      emotions: [snap([{ id: 'e1', data: { studentNumber: 99, emotion: 'x', date: '2026-06-20' } }])],
    });
    const result = await fetchBatchStudentEmotions([student()], deps);
    expect(result.doc1).toEqual({ recent: null, lastDate: null, totalCount: 0 });
  });

  it('returns {} (and does not throw) when a Firestore dep is missing', async () => {
    const result = await fetchBatchStudentEmotions([student()], { db: {} });
    expect(result).toEqual({});
  });
});

describe('student-batch-repository: fetchBatchStudentTests', () => {
  it('returns {} for empty students', async () => {
    expect(await fetchBatchStudentTests([], fakeDeps())).toEqual({});
  });

  it('maps SCT/HTP/personality/relationship latest dates with injected calculateTestStatus', async () => {
    const deps = fakeDeps({
      sct_tests: [snap([{ id: 'sct1', data: { date: '2026-06-10', student: { number: 1, school: '한국초', grade: 4, class: 1 } } }])],
      htp_tests: [snap([{ id: 'htp1', data: { date: '2026-06-11', studentInfo: { number: 1, school: '한국초', grade: 4, class: 1 } } }])],
      personalityResults: [snap([{ id: 'p1', data: { studentNumber: 1, createdAt: '2026-06-12' } }])],
      relationshipResults: [snap([{ id: 'r1', data: { studentNumber: 1, testDate: '2026-06-13' } }])],
    });

    const calculateTestStatus = vi.fn(() => 'recent');
    const result = await fetchBatchStudentTests([student()], deps, { calculateTestStatus });

    expect(result.doc1.sct).toMatchObject({ date: '2026-06-10', status: 'recent', id: 'sct1' });
    expect(result.doc1.htp).toMatchObject({ date: '2026-06-11', status: 'recent', id: 'htp1' });
    expect(result.doc1.personality).toMatchObject({ status: 'recent', id: 'p1' });
    expect(result.doc1.relationship).toMatchObject({ status: 'recent', id: 'r1' });
    expect(calculateTestStatus).toHaveBeenCalled();
  });

  it('keeps the latest SCT and falls back to string search', async () => {
    const deps = fakeDeps({
      sct_tests: [
        snap([]), // 숫자 검색 0건 → 문자열 폴백
        snap([
          { id: 'sctOld', data: { date: '2026-05-01', student: { number: 1, school: '한국초', grade: 4, class: 1 } } },
          { id: 'sctNew', data: { date: '2026-06-01', student: { number: 1, school: '한국초', grade: 4, class: 1 } } },
        ]),
      ],
    });

    const result = await fetchBatchStudentTests([student()], deps, { calculateTestStatus: () => 'ok' });
    expect(result.doc1.sct).toMatchObject({ date: '2026-06-01', id: 'sctNew' });
  });

  it('extracts relationship student number from composite studentId', async () => {
    const deps = fakeDeps({
      relationshipResults: [snap([{ id: 'r1', data: { studentId: '한국초_4_1_1', createdAt: '2026-06-09' } }])],
    });

    const result = await fetchBatchStudentTests([student()], deps, { calculateTestStatus: () => 'ok' });
    expect(result.doc1.relationship.id).toBe('r1');
    expect(result.doc1.relationship.status).toBe('ok');
  });

  it('leaves tests as no-test when nothing matches', async () => {
    const result = await fetchBatchStudentTests([student()], fakeDeps(), { calculateTestStatus: () => 'ok' });
    expect(result.doc1.sct).toEqual({ date: null, status: 'no-test' });
    expect(result.doc1.relationship).toEqual({ date: null, status: 'no-test' });
  });

  it('빗속의 사람·가족화의 최신 검사를 각 저장 위치에서 찾는다(숫자·문자열 문서 모두)', async () => {
    const who = { number: '1', school: '한국초', grade: 4, class: 1 };
    const deps = fakeDeps({
      pitr_tests: [
        snap([{ id: 'pitrOld', data: { date: '2026-05-01', student: who, drawing: { pitr: 'img' } } }]),
        snap([{ id: 'pitrNew', data: { date: '2026-06-01', student: who, drawings: { pitr: 'img' } } }]),
      ],
      kfd_tests: [snap([
        { id: 'kfdMorning', data: { date: '2026-06-02', createdAt: '2026-06-02T01:00', studentInfo: who, drawing: 'img' } },
        { id: 'kfdAgain', data: { date: '2026-06-02', createdAt: '2026-06-02T05:00', studentInfo: who, drawing: 'img' } },
      ])],
    });
    const result = await fetchBatchStudentTests([student()], deps, { calculateTestStatus: () => 'ok' });
    expect(result.doc1.pitr).toMatchObject({ date: '2026-06-01', id: 'pitrNew', status: 'ok' });
    expect(result.doc1.kfd).toMatchObject({ date: '2026-06-02', id: 'kfdAgain' });
    expect(deps.where).toHaveBeenCalledWith('student.grade', '==', '4');
    expect(deps.where).toHaveBeenCalledWith('studentInfo.grade', '==', 4);
  });

  it('그림이 없는 빈 문서는 실시한 검사로 보지 않고, 한 검사의 조회 오류가 다른 검사를 막지 않는다', async () => {
    const who = { number: 1 };
    const deps = fakeDeps({
      pitr_tests: [snap([{ id: 'empty', data: { date: '2026-06-01', student: who } }])],
      kfd_tests: [snap([{ id: 'kfd1', data: { date: '2026-06-02', studentInfo: who, drawing: 'img' } }])],
    });
    const getDocs = deps.getDocs;
    deps.getDocs = vi.fn((q) => (q.ref.name === 'htp_tests' ? Promise.reject(new Error('x')) : getDocs(q)));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = await fetchBatchStudentTests([student()], deps, { calculateTestStatus: () => 'ok' });
    console.warn.mockRestore();
    expect(result.doc1.pitr).toEqual({ date: null, status: 'no-test' });
    expect(result.doc1.kfd.id).toBe('kfd1');
  });
});
