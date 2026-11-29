import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { updateStudentById, deleteStudentById } from '../../src/data/students-repository.js';
import { deleteTestResultsByConditions } from '../../src/data/test-results-repository.js';
import { deleteEmotionsByConditions } from '../../src/data/emotions-repository.js';
import { deleteStudentCascade, saveStudentEdit, transferStudent } from '../../src/data/student-management-repository.js';

const SCHOOL = '한국 초';
const who = (number, extra = {}) => ({ school: SCHOOL, grade: '4', class: '1', number, name: `학생${number}`, ...extra });
// '지난 상담 바로 기록'이 저장하는 모양: 번호가 문자열이고 studentId가 없다.
const counseling = (number, extra = {}) => ({
  school: SCHOOL, grade: '4', class: '1', studentNumber: String(number), studentName: `학생${number}`,
  summary: '상담', status: 'completed', ...extra,
});
const reportId = (number, grade = 4, cls = 1) => `comprehensive_한국초_${grade}_${cls}_${number}`;

function setup(...seeds) {
  const fs = createFakeFirestore();
  fs.seed({ students: { s3: who(3, { gender: '남' }), s5: who(5, { gender: '여' }) } });
  seeds.forEach((seed) => fs.seed(seed));
  const all = () => Object.fromEntries(
    Object.entries(JSON.parse(fs.serialize())).filter(([, docs]) => Object.keys(docs).length > 0),
  );
  const read = (collection) => all()[collection] || {};
  const deps = {
    ...fs, updateStudentById, deleteStudentById, deleteTestResultsByConditions, deleteEmotionsByConditions,
  };
  const edit = (changes, { admin = false, deps: extra = {} } = {}) => {
    const student = { id: 's3', ...read('students').s3 };
    const form = { name: student.name, gender: student.gender, number: String(student.number), ...changes };
    return saveStudentEdit(student, form, admin, { ...deps, ...extra });
  };
  return { fs, all, read, edit, deps };
}

let related;
beforeEach(() => {
  related = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('window', { updateStudentRelatedData: related });
});
afterEach(() => vi.unstubAllGlobals());

async function expectBlocked(ctx, action, message) {
  const before = ctx.all();
  await expect(action()).rejects.toMatchObject({ userMessage: expect.stringContaining(message) });
  expect(ctx.all()).toEqual(before);
  expect(related).not.toHaveBeenCalled();
}

describe('상담 기록 이동', () => {
  it('문자열·숫자로 저장된 본인 기록을 원래 자료형 그대로 옮기고 다른 학생 기록은 그대로 둔다', async () => {
    const { read, edit } = setup({
      counselingRecords: {
        text: counseling(3),
        num: counseling(3, { studentNumber: 3, grade: 4, class: 1 }),
        other: counseling(5),
        otherClass: counseling(3, { class: '2' }),
        otherSchool: counseling(3, { school: '다른초' }),
      },
    });
    await edit({ number: '10' });
    const records = read('counselingRecords');
    expect(records.text).toMatchObject({ studentNumber: '10', grade: '4', class: '1', studentId: 's3', summary: '상담' });
    expect(records.num).toMatchObject({ studentNumber: 10, grade: 4, class: 1, studentId: 's3' });
    expect(records.other).toEqual(counseling(5));
    expect(records.otherClass.studentNumber).toBe('3');
    expect(records.otherSchool.studentNumber).toBe('3');
  });

  it('작년 같은 번호 학생의 기록은 옮기지 않고 이름도 바꾸지 않는다', async () => {
    const lastYear = counseling(3, { studentNumber: 3, studentName: '졸업생' });
    const { read, edit } = setup({ counselingRecords: { mine: counseling(3), lastYear } });
    await edit({ number: '10', name: '새이름' });
    expect(read('counselingRecords').mine).toMatchObject({ studentNumber: '10', studentName: '새이름' });
    expect(read('counselingRecords').lastYear).toEqual(lastYear);
  });

  it('이름이 같아도 다른 학생의 문서 ID나 다른 식별자가 적혀 있으면 옮기지 않는다', async () => {
    const byId = counseling(3, { studentId: 's5' });
    const byComposite = counseling(3, { studentId: '한국 초_4_1_8' });
    const { read, edit } = setup({ counselingRecords: { byId, byComposite } });
    await edit({ number: '10' });
    expect(read('counselingRecords')).toEqual({ byId, byComposite });
  });

  it('문서 ID가 본인이면 저장된 이름이나 번호가 예전 값이어도 새 정보로 맞춘다', async () => {
    const { read, edit } = setup({
      counselingRecords: { old: counseling(8, { studentName: '예전이름', studentId: 's3' }) },
    });
    await edit({ number: '10' });
    expect(read('counselingRecords').old).toMatchObject({ studentNumber: '10', studentName: '학생3' });
  });

  it('이름만 바꾸면 본인 기록의 이름만 바뀌고 번호는 그대로다', async () => {
    const lastYear = counseling(3, { studentName: '졸업생' });
    const { read, edit } = setup({
      counselingRecords: { mine: counseling(3), lastYear },
      comprehensive_reports: { [reportId(3)]: { studentNumber: 3 } },
    });
    await edit({ name: '새이름' });
    expect(read('students').s3.name).toBe('새이름');
    expect(read('counselingRecords').mine).toMatchObject({ studentNumber: '3', studentName: '새이름' });
    expect(read('counselingRecords').lastYear).toEqual(lastYear);
    expect(Object.keys(read('comprehensive_reports'))).toEqual([reportId(3)]);
  });

  it.each([['문자열', '10'], ['숫자', 10]])('새 번호에 누구 것인지 모르는 상담 기록(%s)이 있으면 막는다', async (_type, studentNumber) => {
    const ctx = setup({ counselingRecords: { left: counseling(10, { studentNumber, studentName: '졸업생' }) } });
    await expectBlocked(ctx, () => ctx.edit({ number: '10' }), '상담 기록 1건');
  });
});

describe('교사용 보고서 이동', () => {
  const report = { studentNumber: 3, report: { overallScore: 7 }, version: 2 };

  it('종합보고서를 새 번호로 옮기고 예전 번호에는 남기지 않는다', async () => {
    const { read, edit } = setup({
      comprehensive_reports: {
        [reportId(3)]: report,
        [reportId(5)]: { studentNumber: 5 },
        comprehensive_다른초_4_1_3: { studentNumber: 3 },
      },
    });
    await edit({ number: '10' });
    expect(read('comprehensive_reports')).toEqual({
      [reportId(10)]: { ...report, studentNumber: 10 },
      [reportId(5)]: { studentNumber: 5 },
      comprehensive_다른초_4_1_3: { studentNumber: 3 },
    });
  });

  it('보고서에 학생 정보가 들어 있으면 자료형을 지키며 함께 바꾼다', async () => {
    const info = who('3', { grade: 4, memo: '유지' });
    const { read, edit } = setup({ comprehensive_reports: { [reportId(3)]: { studentInfo: info } } });
    await edit({ number: '10', grade: '5', class: '2' }, { admin: true });
    expect(read('comprehensive_reports')[reportId(10, 5, 2)].studentInfo)
      .toEqual({ ...info, grade: 5, class: '2', number: '10' });
  });

  it('SCT·HTP 보고서와 성격돋보기 보고서도 옮긴 검사와 계속 연결된다', async () => {
    const otherReport = { personalityResultId: 'per2', studentInfo: who(5) };
    const { read, edit } = setup({
      sct_tests: { sct1: { student: who(3) } },
      htp_tests: { htp1: { studentInfo: who(3) } },
      personalityResults: {
        per1: { school: SCHOOL, grade: '4', class: '1', studentNumber: 3, name: '학생3' },
      },
      ai_analysis_results: {
        한국초_4_1_3_sct1_sct: { testId: 'sct1', studentInfo: who(3) },
        한국초_4_1_3_htp1_htp: { testId: 'htp1' },
        한국초_4_1_5_sct9_sct: { testId: 'sct9' },
      },
      personalityTeacherReports: {
        r1: { personalityResultId: 'per1', studentInfo: who(3), report: '내용' },
        r2: otherReport,
      },
    });
    await edit({ number: '10' });
    const analysis = read('ai_analysis_results');
    expect(Object.keys(analysis).sort()).toEqual([
      '한국초_4_1_10_htp1_htp', '한국초_4_1_10_sct1_sct', '한국초_4_1_5_sct9_sct',
    ]);
    expect(analysis['한국초_4_1_10_sct1_sct'].studentInfo.number).toBe(10);
    expect(read('personalityTeacherReports').r1).toMatchObject({ studentInfo: { number: 10, name: '학생3' }, report: '내용' });
    expect(read('personalityTeacherReports').r2).toEqual(otherReport);
  });

  it('새 번호에 이미 종합보고서가 있으면 옮길 보고서가 없어도 막는다', async () => {
    const ctx = setup({ comprehensive_reports: { [reportId(10)]: { studentNumber: 10 } } });
    await expectBlocked(ctx, () => ctx.edit({ number: '10' }), '종합보고서 1건');
  });

  it('지금 번호의 종합보고서에 다른 학생 이름이 적혀 있으면 막는다', async () => {
    const ctx = setup({ comprehensive_reports: { [reportId(3)]: { studentInfo: who(3, { name: '학생5' }) } } });
    await expectBlocked(ctx, () => ctx.edit({ number: '10' }), '종합보고서');
  });

  it('화면에 임시로 둔 보고서를 비운다', async () => {
    window.OverviewModule = { state: { aiResults: { '3_comprehensive': {} } } };
    window.SCTModule = { state: { aiResults: { a: {} } } };
    await setup().edit({ number: '10' });
    expect(window.OverviewModule.state.aiResults).toEqual({});
    expect(window.SCTModule.state.aiResults).toEqual({});
  });
});

describe('한 번에 저장하고, 실패하면 다시 저장할 수 있다', () => {
  const seed = {
    counselingRecords: { c: counseling(3) },
    comprehensive_reports: { [reportId(3)]: { studentNumber: 3 } },
  };

  it('저장이 실패하면 학생·상담·보고서가 모두 그대로이고, 다시 저장하면 끝난다', async () => {
    const { fs, all, read, edit } = setup(seed);
    const before = all();
    const writeBatch = () => ({ ...fs.writeBatch(), commit: async () => { throw new Error('network'); } });
    await expect(edit({ number: '10' }, { deps: { writeBatch } }))
      .rejects.toMatchObject({ userMessage: expect.stringContaining('다시 저장') });
    expect(all()).toEqual(before);

    await edit({ number: '10' });
    expect(read('students').s3.number).toBe(10);
    expect(read('counselingRecords').c.studentNumber).toBe('10');
    expect(Object.keys(read('comprehensive_reports'))).toEqual([reportId(10)]);
  });

  it('상담 기록까지 더해 한 번에 저장할 수 있는 양을 넘으면 막는다', async () => {
    const many = Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`c${i}`, counseling(3)]));
    const ctx = setup({ counselingRecords: many });
    await expectBlocked(ctx, () => ctx.edit({ number: '10' }), '너무 많아');
    await expectBlocked(ctx, () => ctx.edit({ name: '새이름' }), '너무 많아');
  });
});

describe('관리자의 학생 이전', () => {
  const target = { school: '새봄초', grade: '5', class: '2', number: 7 };

  it('검사·상담·보고서를 함께 옮기고 감정·고민 이동에 학생 ID와 이름을 넘긴다', async () => {
    const { read, deps } = setup({
      sct_tests: { sct1: { student: who(3) }, other: { student: who(5) } },
      counselingRecords: { c: counseling(3) },
      comprehensive_reports: { [reportId(3)]: { studentNumber: 3 } },
    });
    await transferStudent('s3', target, deps);
    expect(read('students').s3).toMatchObject({ ...target, name: '학생3', gender: '남' });
    expect(read('sct_tests').sct1.student).toMatchObject(target);
    expect(read('sct_tests').other.student).toEqual(who(5));
    expect(read('counselingRecords').c).toMatchObject({ school: '새봄초', grade: '5', class: '2', studentNumber: '7' });
    expect(Object.keys(read('comprehensive_reports'))).toEqual(['comprehensive_새봄초_5_2_7']);
    expect(related).toHaveBeenCalledWith(
      { id: 's3', ...who(3) },
      { id: 's3', name: '학생3', ...target },
    );
  });

  it('그 번호를 쓰는 학생이나 주인을 모르는 기록이 있으면 막는다', async () => {
    const used = setup({ students: { x: { ...target, number: '7', name: '원래학생' } } });
    await expectBlocked(used, () => transferStudent('s3', target, used.deps), '이미 다른 학생');
    const left = setup({ kfd_tests: { k: { studentInfo: { ...target, name: '졸업생' } } } });
    await expectBlocked(left, () => transferStudent('s3', target, left.deps), '가족화 1건');
  });

  it('없는 학생이면 이유를 알리고, 감정·고민 이동이 실패하면 학생은 이전 소속에 남는다', async () => {
    const ctx = setup();
    await expect(transferStudent('none', target, ctx.deps))
      .rejects.toMatchObject({ userMessage: expect.stringContaining('찾을 수 없습니다') });
    related.mockRejectedValueOnce(new Error('network'));
    await expect(transferStudent('s3', target, ctx.deps)).rejects.toThrow('network');
    expect(ctx.read('students').s3).toMatchObject(who(3));
  });
});

describe('학생 삭제', () => {
  const seed = {
    comprehensive_reports: {
      [reportId(3)]: { studentNumber: 3 },
      [reportId(5)]: { studentNumber: 5 },
      comprehensive_다른초_4_1_3: { studentNumber: 3 },
    },
    sct_tests: { t: { student: who(3) } },
  };

  it('본인 종합보고서만 지워, 그 번호를 새로 쓰는 학생에게 보이지 않게 한다', async () => {
    const { read, deps } = setup(seed);
    const counts = await deleteStudentCascade({ id: 's3', ...who(3) }, deps);
    expect(counts.comprehensiveReports).toBe(1);
    expect(Object.keys(read('comprehensive_reports')).sort()).toEqual(['comprehensive_다른초_4_1_3', reportId(5)]);
    expect(Object.keys(read('students'))).toEqual(['s5']);
  });

  it('종합보고서를 지우지 못하면 다른 기록과 학생을 지우기 전에 멈춘다', async () => {
    const { all, deps } = setup(seed);
    const before = all();
    const getDoc = async () => { throw new Error('network'); };
    await expect(deleteStudentCascade({ id: 's3', ...who(3) }, { ...deps, getDoc })).rejects.toThrow('network');
    expect(all()).toEqual(before);
  });
});
