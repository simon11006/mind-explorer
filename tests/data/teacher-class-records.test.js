import { describe, it, expect } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { updateTeacherById } from '../../src/data/teacher-settings-repository.js';
import {
  executeTeacherDeleteCascade, previewTeacherDelete, saveTeacherEditRecord,
} from '../../src/data/teacher-management-repository.js';

const SCHOOL = '한국초';
const who = (number, extra = {}) => ({ school: SCHOOL, grade: '4', class: '1', number, name: `학생${number}`, ...extra });
const flat = (number, extra = {}) => ({
  school: SCHOOL, grade: '4', class: '1', studentNumber: number, studentName: `학생${number}`, ...extra,
});
const TEACHER = { id: 'kim', name: '김교사', school: SCHOOL, grade: '4', class: '1' };

function setup(...seeds) {
  const fs = createFakeFirestore();
  fs.seed({ teachers: { t1: TEACHER }, students: { s1: who(1), s2: who(2, { grade: 4, class: 1 }) } });
  seeds.forEach((seed) => fs.seed(seed));
  const all = () => Object.fromEntries(
    Object.entries(JSON.parse(fs.serialize())).filter(([, docs]) => Object.keys(docs).length > 0),
  );
  const read = (name) => all()[name] || {};
  return { fs, all, read, deps: { ...fs, updateTeacherById } };
}

function failingBatch(fs, failAt) {
  let commits = 0;
  return () => {
    const batch = fs.writeBatch();
    const commit = batch.commit;
    batch.commit = async () => {
      commits += 1;
      if (commits >= failAt) throw new Error('network');
      await commit();
    };
    return batch;
  };
}

describe('교사의 학교·학년·반을 바꿀 때', () => {
  const records = {
    student_badges: { b1: flat(1), b2: flat(2, { grade: 4, class: 1 }) },
    sct_tests: { sct: { student: who(1) } },
    emotions: { [`${SCHOOL}_4_1_1_2026-11-30`]: flat(1, { date: '2026-11-30' }) },
  };
  const save = (deps, changes) => saveTeacherEditRecord({ ...TEACHER, docId: 't1' }, { ...TEACHER, ...changes }, null, deps);

  it('학급 학생 모두와 그 기록을 함께 옮긴다', async () => {
    const { read, deps } = setup(records);
    const result = await save(deps, { grade: '5', class: '2' });
    expect(result.studentUpdateCount).toBe(2);
    expect(read('teachers').t1).toMatchObject({ grade: '5', class: '2' });
    expect(read('students').s1).toMatchObject({ grade: '5', class: '2', number: 1 });
    expect(read('students').s2).toMatchObject({ grade: '5', class: '2', number: 2 });
    expect(read('student_badges').b1).toMatchObject({ grade: '5', class: '2' });
    expect(read('student_badges').b2).toMatchObject({ grade: '5', class: '2' });
    expect(read('sct_tests').sct.student).toMatchObject({ grade: '5', class: '2' });
    expect(Object.keys(read('emotions'))).toEqual([`${SCHOOL}_5_2_1_2026-11-30`]);
  });

  it('한 명이라도 새 반의 학생과 겹치면 교사와 모든 학생을 그대로 둔다', async () => {
    const ctx = setup(records, { students: { used: who(2, { grade: '5', class: '2', name: '원래학생' }) } });
    const before = ctx.all();
    await expect(save(ctx.deps, { id: 'newid', grade: '5', class: '2' }))
      .rejects.toMatchObject({ userMessage: expect.stringContaining('2번') });
    expect(ctx.all()).toEqual(before);
  });

  it('중간에 실패하면 교사는 이전 반에 남고, 다시 저장하면 나머지 학생까지 옮긴다', async () => {
    const ctx = setup(records);
    await expect(save({ ...ctx.deps, writeBatch: failingBatch(ctx.fs, 2) }, { grade: '5', class: '2' })).rejects.toThrow('network');
    expect(ctx.read('teachers').t1).toMatchObject({ grade: '4', class: '1' });
    await save(ctx.deps, { grade: '5', class: '2' });
    expect(ctx.read('teachers').t1).toMatchObject({ grade: '5', class: '2' });
    expect(Object.values(ctx.read('students')).every(({ grade }) => grade === '5')).toBe(true);
  });
});

describe('교사와 학급을 삭제할 때', () => {
  const classRecords = (number, id, school = SCHOOL) => ({
    htp_tests: { [`htp-${id}`]: { studentInfo: who(number, { school }) } },
    kfd_tests: { [`kfd-${id}`]: { studentInfo: who(number, { school }) } },
    emotionLearningProgress: { [`learn-${id}`]: flat(number, { school }) },
    emotionWordProgress: { [`word-${id}`]: flat(number, { school }) },
    studentDailyActivities: { [`act-${id}`]: flat(String(number), { school, studentId: id }) },
    relationshipResults: { [`rel-${id}`]: flat(number, { school }) },
    relationshipTeacherReports: { [`rtr-${id}`]: { relationshipResultId: `rel-${id}` } },
    ai_analysis_results: { [`${school}_4_1_${number}_htp-${id}_htp`]: { testId: `htp-${id}` } },
  });
  const run = async (deps) => {
    const teacher = { ...TEACHER, docId: 't1' };
    const { targetStudents } = await previewTeacherDelete(teacher, deps);
    return executeTeacherDeleteCascade(teacher, targetStudents, deps);
  };

  it('학급 학생의 기록을 빠짐없이 지우고, 다른 학교의 기록은 그대로 둔다', async () => {
    const { read, deps } = setup(classRecords(1, 's1'), classRecords(1, 'x', '다른초'), {
      comprehensive_reports: {
        [`comprehensive_${SCHOOL}_4_1_1`]: { studentNumber: 1 },
        comprehensive_1: { studentNumber: 1 },
        comprehensive_다른초_4_1_1: { studentNumber: 1 },
      },
    });
    await run(deps);
    const others = classRecords(1, 'x', '다른초');
    Object.entries(others).forEach(([name, docs]) => expect(read(name), name).toEqual(docs));
    expect(Object.keys(read('comprehensive_reports')).sort()).toEqual(['comprehensive_1', 'comprehensive_다른초_4_1_1']);
    expect(read('students')).toEqual({});
    expect(read('teachers')).toEqual({});
  });

  it('하나라도 조회하지 못하면 아무것도 지우지 않는다', async () => {
    const ctx = setup(classRecords(1, 's1'));
    const before = ctx.all();
    const getDocs = async (q) => {
      if (q.path === 'kfd_tests') throw new Error('network');
      return ctx.fs.getDocs(q);
    };
    await expect(run({ ...ctx.deps, getDocs })).rejects.toThrow('network');
    expect(ctx.all()).toEqual(before);
  });

  it('지우다 실패하면 학생과 교사가 남아 다시 삭제할 수 있다', async () => {
    const many = Object.fromEntries(Array.from({ length: 600 }, (_, i) => [`e${i}`, flat(1)]));
    const ctx = setup({ emotions: many });
    await expect(run({ ...ctx.deps, writeBatch: failingBatch(ctx.fs, 2) })).rejects.toThrow('network');
    expect(Object.keys(ctx.read('students'))).toHaveLength(2);
    expect(ctx.read('teachers').t1).toBeDefined();
    await run(ctx.deps);
    expect(ctx.read('emotions')).toEqual({});
    expect(ctx.read('students')).toEqual({});
  });
});
