import { describe, it, expect } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { updateStudentById } from '../../src/data/students-repository.js';
import { studentDailyActivityId } from '../../src/data/student-daily-activity-repository.js';
import {
  deleteStudentCascade, renameStudent, saveStudentEdit, transferStudent,
} from '../../src/data/student-management-repository.js';

const SCHOOL = '한국초';
const who = (number, extra = {}) => ({ school: SCHOOL, grade: '4', class: '1', number, name: `학생${number}`, ...extra });
const flat = (number, extra = {}) => ({
  school: SCHOOL, grade: '4', class: '1', studentNumber: number, studentName: `학생${number}`, ...extra,
});
const DATE = '2026-11-30';
const emotionId = (number, date = DATE) => `${SCHOOL}_4_1_${number}_${date}`;
const activityId = (id) => studentDailyActivityId({ id }, 'emotion', DATE);

function records(number, id) {
  return {
    emotions: { [emotionId(number)]: flat(number, { date: DATE, emotion: '기쁨' }) },
    worryPosts: { [`post-${id}`]: flat(number, { authorId: id, studentId: id, authorName: `학생${number}`, title: '고민' }) },
    aiChatSessions: { [`chat-${id}`]: { studentId: `${SCHOOL}_4_1_${number}`, studentName: `학생${number}`, messages: ['안녕'] } },
    counselingRequests: { [`req-${id}`]: flat(number, { status: 'pending' }) },
    student_badges: { [`badge-${id}`]: flat(number, { badges: [{ type: 'first' }] }) },
    emotionLearningProgress: { [`${SCHOOL}_4_1_${number}_L2`]: flat(number, { level: 2, passed: true }) },
    emotionWordProgress: { [`${SCHOOL}_4_1_${number}`]: flat(number, { words: { 기뻐: DATE } }) },
    studentDailyActivities: {
      [activityId(id)]: {
        studentId: id, school: SCHOOL, grade: '4', class: '1', studentNumber: String(number), activity: 'emotion', date: DATE, points: 5,
      },
    },
  };
}
const COLLECTIONS = Object.keys(records(1, 'x'));

function setup(...seeds) {
  const fs = createFakeFirestore();
  fs.seed({ students: { s3: who(3, { gender: '남' }), s5: who(5) } });
  seeds.forEach((seed) => fs.seed(seed));
  const all = () => Object.fromEntries(
    Object.entries(JSON.parse(fs.serialize())).filter(([, docs]) => Object.keys(docs).length > 0),
  );
  const read = (name) => all()[name] || {};
  const deps = { ...fs, updateStudentById };
  const edit = (changes, { admin = false, deps: extra = {} } = {}) => {
    const student = { id: 's3', ...read('students').s3 };
    const form = { name: student.name, gender: student.gender, number: String(student.number), ...changes };
    return saveStudentEdit(student, form, admin, { ...deps, ...extra });
  };
  const remove = (id = 's3', extra = {}) => deleteStudentCascade({ id, ...read('students')[id] }, { ...deps, ...extra });
  return { fs, all, read, deps, edit, remove };
}

// 몇 번째 저장부터 실패하게 할지 정한다.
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

async function expectBlocked(ctx, action, message) {
  const before = ctx.all();
  await expect(action()).rejects.toMatchObject({ userMessage: expect.stringContaining(message) });
  expect(ctx.all()).toEqual(before);
}

describe('번호·소속을 바꾸면 나머지 기록도 함께 옮긴다', () => {
  it('여덟 가지 기록이 새 번호로 옮겨지고 다른 학생의 기록은 그대로다', async () => {
    const { read, edit } = setup(records(3, 's3'), records(5, 's5'));
    const friend = records(5, 's5');
    await edit({ number: '10' });

    expect(read('emotions')[emotionId(10)]).toMatchObject({ studentNumber: 10, emotion: '기쁨' });
    expect(read('emotions')[emotionId(3)]).toBeUndefined();
    expect(read('worryPosts')['post-s3']).toMatchObject({ studentNumber: 10, authorId: 's3', title: '고민' });
    expect(read('aiChatSessions')['chat-s3']).toMatchObject({ studentId: `${SCHOOL}_4_1_10`, messages: ['안녕'] });
    expect(read('counselingRequests')['req-s3']).toMatchObject({ studentNumber: 10, status: 'pending' });
    expect(read('student_badges')['badge-s3']).toMatchObject({ studentNumber: 10, badges: [{ type: 'first' }] });
    expect(read('emotionLearningProgress')[`${SCHOOL}_4_1_10_L2`]).toMatchObject({ studentNumber: 10, passed: true });
    expect(read('emotionLearningProgress')[`${SCHOOL}_4_1_3_L2`]).toBeUndefined();
    expect(read('emotionWordProgress')[`${SCHOOL}_4_1_10`].words).toEqual({ 기뻐: DATE });
    expect(read('emotionWordProgress')[`${SCHOOL}_4_1_3`]).toBeUndefined();
    expect(read('studentDailyActivities')[activityId('s3')]).toMatchObject({ studentId: 's3', studentNumber: '10', points: 5 });
    COLLECTIONS.forEach((name) => {
      const [id, data] = Object.entries(friend[name])[0];
      expect(read(name)[id], name).toEqual(data);
    });
  });

  it('학생 이전에서도 학교·학년·반까지 모두 바뀌고, 학생 문서와 자료형이 같다', async () => {
    const { read, deps } = setup(records(3, 's3'));
    await transferStudent('s3', { school: '새봄초', grade: 5, class: 2, number: 7 }, deps);
    const moved = { school: '새봄초', grade: 5, class: 2, studentNumber: 7 };
    expect(read('emotions')[`새봄초_5_2_7_${DATE}`]).toMatchObject(moved);
    expect(read('student_badges')['badge-s3']).toMatchObject(moved);
    expect(read('emotionWordProgress')['새봄초_5_2_7']).toMatchObject(moved);
    expect(read('aiChatSessions')['chat-s3'].studentId).toBe('새봄초_5_2_7');
    expect(read('studentDailyActivities')[activityId('s3')]).toMatchObject({
      school: '새봄초', grade: '5', class: '2', studentNumber: '7',
    });
  });

  it('숫자와 문자열이 섞여 있어도 찾고, 학생 문서의 자료형에 맞춘다', async () => {
    const { read, edit } = setup({
      student_badges: { mixed: flat('3', { grade: 4, class: 1, badges: [] }) },
    });
    await edit({ number: '10' });
    expect(read('student_badges').mixed).toMatchObject({ grade: '4', class: '1', studentNumber: 10 });
  });

  it('학생 문서의 자료형만 바뀌어도 기록을 계속 찾을 수 있다', async () => {
    const { fs, read, edit } = setup({ student_badges: { mine: flat(3, { grade: 4, class: 1 }) } });
    fs.seed({ students: { s3: who(3, { grade: 4, class: 1, gender: '남' }) } });
    await edit({ grade: '4', class: '1' }, { admin: true });
    expect(read('students').s3).toMatchObject({ grade: '4', class: '1' });
    expect(read('student_badges').mine).toMatchObject({ grade: '4', class: '1' });
  });

  it('같은 번호여도 다른 학교·학년·반의 기록은 건드리지 않는다', async () => {
    const others = {
      school: flat(3, { school: '다른초' }), grade: flat(3, { grade: '5' }), cls: flat(3, { class: '11' }),
    };
    const { read, edit } = setup({ student_badges: others, counselingRequests: others });
    await edit({ number: '10' });
    expect(read('student_badges')).toEqual(others);
    expect(read('counselingRequests')).toEqual(others);
  });
});

describe('교우관계 월별 순위', () => {
  const ranking = (cls, play) => ({ school: SCHOOL, grade: '4', class: cls, month: '2026-10', rankings: { play } });
  const seed = {
    relationship_rankings: { mine: ranking('1', { 3: 2, 5: 1, 10: 9 }), other: ranking('2', { 3: 4 }) },
  };

  it('번호가 바뀌면 그 학생의 순위도 옮기고, 새 번호에 남은 예전 순위는 이어받지 않는다', async () => {
    const { read, edit } = setup(seed);
    await edit({ number: '10' });
    expect(read('relationship_rankings').mine.rankings).toEqual({ play: { 5: 1, 10: 2 } });
    expect(read('relationship_rankings').other.rankings).toEqual({ play: { 3: 4 } });
  });

  it('다른 반으로 가거나 삭제하면 다음 학생에게 순위가 이어지지 않는다', async () => {
    const moved = setup(seed);
    await transferStudent('s3', { school: SCHOOL, grade: '5', class: '1', number: 3 }, moved.deps);
    expect(moved.read('relationship_rankings').mine.rankings).toEqual({ play: { 5: 1, 10: 9 } });
    const removed = setup(seed);
    await removed.remove();
    expect(removed.read('relationship_rankings').mine.rankings).toEqual({ play: { 5: 1, 10: 9 } });
  });
});

describe('다른 학생의 기록을 가져오지 않는다', () => {
  it('고민 글은 번호가 같아도 작성자가 다르면 작성자와 이름을 바꾸지 않는다', async () => {
    const other = flat(3, { authorId: 's9', studentId: 's9', authorName: '졸업생', studentName: '졸업생' });
    const { read, edit } = setup({ worryPosts: { other } });
    await edit({ number: '10', name: '새이름' });
    expect(read('worryPosts').other).toEqual(other);
  });

  it('지금 다른 번호를 쓰는 학생의 이름이 적힌 기록은 그대로 두고 개수를 알린다', async () => {
    const other = flat(3, { studentName: '학생5' });
    const { read, edit } = setup({ student_badges: { other }, counselingRequests: { other } });
    const result = await edit({ number: '10' });
    expect(read('student_badges').other).toEqual(other);
    expect(read('counselingRequests').other).toEqual(other);
    expect(result.leftCount).toBe(2);
  });

  it('이름만 다른 예전 기록은 다음 학생에게 보이지 않게 옮기되, 적힌 이름은 바꾸지 않는다', async () => {
    const { read, edit } = setup({
      aiChatSessions: { old: { studentId: `${SCHOOL}_4_1_3`, studentName: '예전이름' } },
    });
    await edit({ number: '10', name: '새이름' });
    expect(read('aiChatSessions').old).toMatchObject({ studentId: `${SCHOOL}_4_1_10`, studentName: '예전이름' });
  });

  it.each([
    ['감정 기록', 'emotions', { [emotionId(10)]: flat(10, { date: DATE }) }],
    ['AI 대화', 'aiChatSessions', { x: { studentId: `${SCHOOL}_4_1_10`, studentName: '졸업생' } }],
    ['상담 요청', 'counselingRequests', { x: flat('10') }],
    ['배지', 'student_badges', { x: flat(10) }],
    ['감정 학습', 'emotionLearningProgress', { [`${SCHOOL}_4_1_10_L1`]: flat(10, { level: 1 }) }],
    ['감정 단어', 'emotionWordProgress', { [`${SCHOOL}_4_1_10`]: flat(10, { words: {} }) }],
  ])('새 번호에 주인을 모르는 기록(%s)이 있으면 막는다', async (label, name, docs) => {
    const ctx = setup(records(3, 's3'), { [name]: docs });
    await expectBlocked(ctx, () => ctx.edit({ number: '10' }), `${label} 1건`);
  });

  it('문서 ID만 새 번호와 겹치는 학습 기록도 덮어쓰지 않고 막는다', async () => {
    const ctx = setup(records(3, 's3'), {
      emotionWordProgress: { [`${SCHOOL}_4_1_10`]: flat(12, { words: { 슬퍼: DATE } }) },
    });
    await expectBlocked(ctx, () => ctx.edit({ number: '10' }), '감정 단어 1건');
  });

  it('감정 기록의 문서 ID가 다른 학생의 예전 기록과 겹쳐도 덮어쓰지 않는다', async () => {
    const stale = flat(12, { date: DATE, emotion: '슬픔' });
    const { read, edit } = setup(records(3, 's3'), { emotions: { [emotionId(10)]: stale } });
    await edit({ number: '10' });
    expect(read('emotions')[emotionId(10)]).toEqual(stale);
    const mine = Object.entries(read('emotions')).filter(([, data]) => data.studentNumber === 10);
    expect(mine).toHaveLength(1);
    expect(mine[0][1].emotion).toBe('기쁨');
    expect(read('emotions')[emotionId(3)]).toBeUndefined();
  });

  it('예전에 옮긴 감정 기록의 문서 ID도 새 번호에 맞춰 나중에 덮어쓰이지 않게 한다', async () => {
    const { read, edit } = setup({ emotions: { [emotionId(8)]: flat(3, { date: DATE, emotion: '기쁨' }) } });
    await edit({ number: '10' });
    expect(Object.keys(read('emotions'))).toEqual([emotionId(10)]);
  });
});

describe('이름 변경', () => {
  it('본인 기록의 이름만 바꾸고, 다른 이름의 기록과 번호는 그대로 둔다', async () => {
    const other = flat(3, { studentName: '졸업생' });
    const { read, edit } = setup(records(3, 's3'), { student_badges: { other } });
    await edit({ name: '새이름' });
    expect(read('emotions')[emotionId(3)]).toMatchObject({ studentName: '새이름', studentNumber: 3 });
    expect(read('worryPosts')['post-s3']).toMatchObject({ authorName: '새이름', studentName: '새이름' });
    expect(read('aiChatSessions')['chat-s3']).toMatchObject({ studentName: '새이름', studentId: `${SCHOOL}_4_1_3` });
    expect(read('student_badges').other).toEqual(other);
  });

  it('학생이 자기 이름을 바꿔도 작년 같은 번호 학생의 상담 기록은 그대로다', async () => {
    const lastYear = flat(3, { studentName: '졸업생' });
    const { read, deps } = setup(records(3, 's3'), {
      counselingRecords: { mine: flat(3), lastYear },
    });
    await renameStudent('s3', '새이름', deps);
    expect(read('students').s3.name).toBe('새이름');
    expect(read('counselingRecords').mine.studentName).toBe('새이름');
    expect(read('counselingRecords').lastYear).toEqual(lastYear);
    expect(read('emotions')[emotionId(3)].studentName).toBe('새이름');
  });

  it('본인 문서가 없으면 같은 번호의 다른 학생 이름을 바꾸지 않는다', async () => {
    const ctx = setup();
    await expectBlocked(ctx, () => renameStudent('없음', '새이름', ctx.deps), '학생 정보를 찾을 수 없습니다');
  });
});

describe('기록이 아주 많거나 중간에 실패해도 잃어버리지 않는다', () => {
  const many = (count) => ({
    emotions: Object.fromEntries(Array.from({ length: count }, (_, i) => {
      const date = `d${String(i).padStart(4, '0')}`;
      return [emotionId(3, date), flat(3, { date })];
    })),
  });

  it('감정 기록이 500건을 넘어도 모두 옮긴다', async () => {
    const { read, edit } = setup(many(600));
    await edit({ number: '10' });
    const docs = Object.entries(read('emotions'));
    expect(docs).toHaveLength(600);
    expect(docs.every(([id, data]) => id === emotionId(10, data.date) && data.studentNumber === 10)).toBe(true);
    expect(read('students').s3.number).toBe(10);
  });

  it.each([['같은 번호로', '10'], ['다른 번호로', '11']])('나누어 저장하다 실패하면 %s 다시 저장해 끝낼 수 있다', async (_label, retry) => {
    const { fs, read, edit } = setup(many(600), { student_badges: { mine: flat(3) } });
    await expect(edit({ number: '10' }, { deps: { writeBatch: failingBatch(fs, 2) } }))
      .rejects.toMatchObject({ userMessage: expect.stringContaining('다시 저장') });
    expect(read('students').s3.number).toBe(3);
    expect(read('student_badges').mine.studentNumber).toBe(3);
    expect(Object.keys(read('emotions'))).toHaveLength(600);

    await edit({ number: retry });
    const docs = Object.values(read('emotions'));
    expect(docs).toHaveLength(600);
    expect(docs.every((data) => data.studentNumber === Number(retry))).toBe(true);
    expect(read('student_badges').mine.studentNumber).toBe(Number(retry));
  });
});

describe('학생 삭제', () => {
  const tests = (number, id) => {
    const info = who(number);
    return {
      sct_tests: { [`sct-${id}`]: { student: info } },
      htp_tests: { [`htp-${id}`]: { studentInfo: info } },
      pitr_tests: { [`pitr-${id}`]: { student: info } },
      kfd_tests: { [`kfd-${id}`]: { studentInfo: info } },
      personalityResults: { [`per-${id}`]: flat(number, { name: info.name }) },
      relationshipResults: { [`rel-${id}`]: flat(number, { studentId: `${SCHOOL}_4_1_${number}` }) },
      counselingRecords: { [`counsel-${id}`]: flat(String(number)) },
      comprehensive_reports: { [`comprehensive_${SCHOOL}_4_1_${number}`]: { studentNumber: number } },
      ai_analysis_results: {
        [`${SCHOOL}_4_1_${number}_sct-${id}_sct`]: { testId: `sct-${id}` },
        [`${SCHOOL}_4_1_${number}_htp-${id}_htp`]: { testId: `htp-${id}` },
      },
      personalityTeacherReports: { [`ptr-${id}`]: { personalityResultId: `per-${id}` } },
      relationshipTeacherReports: { [`rtr-${id}`]: { relationshipResultId: `rel-${id}` } },
    };
  };

  it('본인의 모든 기록을 지우고 다른 학생의 기록은 그대로 둔다', async () => {
    const { all, remove } = setup(records(3, 's3'), tests(3, 's3'), records(5, 's5'), tests(5, 's5'));
    const counts = await remove();
    expect(all()).toEqual({ students: { s5: who(5) }, ...records(5, 's5'), ...tests(5, 's5') });
    expect(Object.values(counts).reduce((sum, count) => sum + count, 0)).toBe(20);
  });

  it('중복 등록된 학생을 지우면 남은 학생의 기록은 그대로다', async () => {
    const { read, remove } = setup(records(3, 's3'), tests(3, 's3'), { students: { copy: who('3', { name: '학생3' }) } });
    const before = COLLECTIONS.map(read);
    await remove('copy');
    expect(read('students').copy).toBeUndefined();
    expect(COLLECTIONS.map(read)).toEqual(before);
    Object.entries(tests(3, 's3')).forEach(([name, docs]) => expect(read(name), name).toEqual(docs));
  });

  it('같은 번호를 쓰는 다른 이름의 학생 기록은 지우지 않는다', async () => {
    const { read, remove } = setup({
      students: { twin: who(3, { name: '쌍둥이' }) },
      student_badges: { mine: flat(3), twin: flat(3, { studentName: '쌍둥이' }), unknown: flat(3, { studentName: '' }) },
      sct_tests: { mine: { student: who(3) }, twin: { student: who(3, { name: '쌍둥이' }) } },
    });
    await remove('s3');
    expect(Object.keys(read('student_badges')).sort()).toEqual(['twin', 'unknown']);
    expect(Object.keys(read('sct_tests'))).toEqual(['twin']);
  });

  it('학년이나 반이 비어 있으면 본인 ID가 적힌 기록만 지운다', async () => {
    const { read, remove } = setup({
      students: { blank: { school: SCHOOL, grade: '4', class: '', number: 3, name: '학생3' } },
      ...records(3, 'other'),
      studentDailyActivities: { [activityId('blank')]: { studentId: 'blank' } },
    });
    await remove('blank');
    expect(read('studentDailyActivities')).toEqual({});
    expect(Object.keys(read('emotions'))).toHaveLength(1);
    expect(read('students').blank).toBeUndefined();
  });

  it('조회나 저장이 실패하면 학생을 남겨 두어 다시 삭제할 수 있다', async () => {
    const { fs, read, all, remove } = setup(records(3, 's3'), tests(3, 's3'));
    const before = all();
    await expect(remove('s3', { getDocs: async () => { throw new Error('network'); } }))
      .rejects.toMatchObject({ userMessage: expect.stringContaining('다시') });
    await expect(remove('s3', { writeBatch: failingBatch(fs, 1) }))
      .rejects.toMatchObject({ userMessage: expect.stringContaining('다시') });
    expect(all()).toEqual(before);
    await remove();
    expect(read('students').s3).toBeUndefined();
    expect(read('aiChatSessions')).toEqual({});
  });

  it('화면을 연 뒤 학생 번호가 바뀌었으면 예전 번호의 기록을 지우지 않고 막는다', async () => {
    const ctx = setup(records(5, 's5'));
    await expectBlocked(
      ctx,
      () => deleteStudentCascade({ id: 's3', ...who(5) }, ctx.deps),
      '새로고침',
    );
  });
});
