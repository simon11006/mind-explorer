import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { updateStudentById } from '../../src/data/students-repository.js';
import { saveStudentEdit } from '../../src/data/student-management-repository.js';

const SCHOOL = '한국초';
const COLLECTIONS = ['sct_tests', 'htp_tests', 'pitr_tests', 'kfd_tests', 'personalityResults', 'relationshipResults'];

const who = (number, extra = {}) => ({ school: SCHOOL, grade: '4', class: '1', number, name: `학생${number}`, ...extra });

// 각 검사를 실제 저장 코드와 같은 모양으로 만든다.
function testDocs(info, id, studentDocId = `s${info.number}`) {
  const { school, grade, class: cls, number, name } = info;
  return {
    sct_tests: { [`sct-${id}`]: { student: { ...info }, date: '2026-10-01', responses: { q1: { answer: '답' } } } },
    htp_tests: { [`htp-${id}`]: { studentId: studentDocId, studentInfo: { ...info }, drawings: { house: 'H' } } },
    pitr_tests: { [`pitr-${id}`]: { student: { ...info }, drawing: { pitr: 'P' } } },
    kfd_tests: { [`kfd-${id}`]: { studentId: studentDocId, studentInfo: { ...info }, drawing: 'K' } },
    personalityResults: { [`per-${id}`]: { school, grade, class: cls, studentNumber: number, name, scores: { o: 3 } } },
    relationshipResults: {
      [`rel-${id}`]: {
        studentId: `${school}_${grade}_${cls}_${number}`,
        studentNumber: number,
        number,
        school,
        grade,
        class: cls,
        month: '2026-10',
        choices: { play: ['s5'] },
      },
    },
  };
}

function setup(...seeds) {
  const fs = createFakeFirestore();
  fs.seed({ students: { s3: who(3, { gender: '남' }), s5: who(5, { gender: '여' }) } });
  seeds.forEach((seed) => fs.seed(seed));
  const read = (collection) => JSON.parse(fs.serialize())[collection] || {};
  // 조회만 해도 빈 컬렉션이 생기므로 비교할 때는 뺀다.
  const all = () => Object.fromEntries(
    Object.entries(JSON.parse(fs.serialize())).filter(([, docs]) => Object.keys(docs).length > 0),
  );
  const edit = async (changes, { admin = false, current, deps = {} } = {}) => {
    const student = current || { id: 's3', ...read('students').s3 };
    const form = { name: student.name, gender: student.gender, number: String(student.number), ...changes };
    return saveStudentEdit(student, form, admin, { ...fs, updateStudentById, ...deps });
  };
  return { fs, read, all, edit };
}

let related;
beforeEach(() => {
  related = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('window', { updateStudentRelatedData: related });
});
afterEach(() => vi.unstubAllGlobals());

describe('학생 번호·소속 변경 시 검사 6종 이동', () => {
  it('번호를 바꾸면 6종이 모두 따라가고 다른 학생의 기록은 그대로다', async () => {
    const { read, edit } = setup(testDocs(who(3), 'mine'), testDocs(who(5), 'friend'));
    const before = Object.fromEntries(COLLECTIONS.map((c) => [c, read(c)]));
    const movedInfo = who(10, { name: '학생3' });

    await edit({ number: '10' });

    expect(read('students').s3.number).toBe(10);
    expect(read('sct_tests')['sct-mine']).toEqual({ ...before.sct_tests['sct-mine'], student: movedInfo });
    expect(read('htp_tests')['htp-mine']).toEqual({ ...before.htp_tests['htp-mine'], studentInfo: movedInfo });
    expect(read('pitr_tests')['pitr-mine']).toEqual({ ...before.pitr_tests['pitr-mine'], student: movedInfo });
    expect(read('kfd_tests')['kfd-mine']).toEqual({ ...before.kfd_tests['kfd-mine'], studentInfo: movedInfo });
    expect(read('personalityResults')['per-mine']).toEqual({ ...before.personalityResults['per-mine'], studentNumber: 10 });
    expect(read('relationshipResults')['rel-mine']).toEqual({
      ...before.relationshipResults['rel-mine'], studentNumber: 10, number: 10, studentId: '한국초_4_1_10',
    });
    COLLECTIONS.forEach((c) => {
      const friendId = Object.keys(before[c]).find((id) => id.endsWith('friend'));
      expect(read(c)[friendId], c).toEqual(before[c][friendId]);
    });
  });

  it('관리자가 학교·학년·반까지 바꾸면 식별자도 함께 바뀐다', async () => {
    const { read, edit } = setup(testDocs(who(3), 'mine'));
    await edit({ number: '7', school: '새봄초', grade: '5', class: '2' }, { admin: true });
    const moved = { school: '새봄초', grade: '5', class: '2' };
    expect(read('students').s3).toMatchObject({ ...moved, number: 7 });
    expect(read('sct_tests')['sct-mine'].student).toMatchObject({ ...moved, number: 7 });
    expect(read('htp_tests')['htp-mine'].studentInfo).toMatchObject({ ...moved, number: 7 });
    expect(read('pitr_tests')['pitr-mine'].student).toMatchObject({ ...moved, number: 7 });
    expect(read('kfd_tests')['kfd-mine'].studentInfo).toMatchObject({ ...moved, number: 7 });
    expect(read('personalityResults')['per-mine']).toMatchObject({ ...moved, studentNumber: 7 });
    expect(read('relationshipResults')['rel-mine']).toMatchObject({ ...moved, studentNumber: 7, studentId: '새봄초_5_2_7' });
  });

  it('숫자·문자열이 섞인 모든 조합을 찾고 문서마다 원래 자료형을 유지한다', async () => {
    const seeds = [];
    const combos = [];
    for (const grade of [4, '4']) {
      for (const cls of [1, '1']) {
        for (const number of [3, '3']) {
          const id = `${typeof grade}-${typeof cls}-${typeof number}`;
          combos.push({ id, grade, cls, number });
          seeds.push(testDocs(who(number, { grade, class: cls, name: '학생3' }), id, 's3'));
        }
      }
    }
    const { read, edit } = setup(...seeds);
    await edit({ number: '10', grade: '5', class: '2' }, { admin: true });

    const like = (value, sample) => (typeof sample === 'number' ? Number(value) : String(value));
    combos.forEach(({ id, grade, cls, number }) => {
      const expected = { grade: like(5, grade), class: like(2, cls), number: like(10, number) };
      const flat = { grade: expected.grade, class: expected.class, studentNumber: expected.number };
      expect(read('sct_tests')[`sct-${id}`].student, id).toMatchObject(expected);
      expect(read('htp_tests')[`htp-${id}`].studentInfo, id).toMatchObject(expected);
      expect(read('pitr_tests')[`pitr-${id}`].student, id).toMatchObject(expected);
      expect(read('kfd_tests')[`kfd-${id}`].studentInfo, id).toMatchObject(expected);
      expect(read('personalityResults')[`per-${id}`], id).toMatchObject(flat);
      expect(read('relationshipResults')[`rel-${id}`], id).toMatchObject({
        ...flat, number: expected.number, studentId: '한국초_5_2_10',
      });
    });
  });

  it('학교·학년·반·번호 중 하나라도 다른 기록은 건드리지 않는다', async () => {
    const { read, edit } = setup(
      testDocs(who(3, { school: '다른초' }), 'school'),
      testDocs(who(3, { grade: '5' }), 'grade'),
      testDocs(who(3, { class: '11' }), 'class'),
      testDocs(who(33), 'number'),
    );
    const before = COLLECTIONS.map(read);
    await edit({ number: '10' });
    expect(COLLECTIONS.map(read)).toEqual(before);
    expect(read('students').s3.number).toBe(10);
  });

  it('한 문서에 학생 정보가 여러 곳 있으면 네 값이 모두 같은 곳만 함께 맞춘다', async () => {
    const { read, edit } = setup({
      htp_tests: {
        both: { studentInfo: who(3), student: who(3) },
        stale: { studentInfo: who(3), student: who(8, { name: '학생3' }) },
      },
      personalityResults: { nested: { studentInfo: who('3'), scores: {} } },
    });
    await edit({ number: '10' });
    expect(read('htp_tests').both.studentInfo.number).toBe(10);
    expect(read('htp_tests').both.student.number).toBe(10);
    expect(read('htp_tests').stale.studentInfo.number).toBe(10);
    expect(read('htp_tests').stale.student.number).toBe(8);
    expect(read('personalityResults').nested.studentInfo.number).toBe('10');
  });

  it('번호 필드 없이 식별자만 있는 예전 교우관계 기록도 옮긴다', async () => {
    const { read, edit } = setup({ relationshipResults: { old: { studentId: '한국초_4_1_3', month: '2025-05' } } });
    await edit({ number: '10' });
    expect(read('relationshipResults').old).toEqual({ studentId: '한국초_4_1_10', month: '2025-05' });
  });

  it('이름만 바꾸면 검사 기록은 그대로이고 기존 연결 갱신은 실행한다', async () => {
    const { read, edit } = setup(testDocs(who(3), 'mine'));
    const before = COLLECTIONS.map(read);
    await edit({ name: '새이름' });
    expect(COLLECTIONS.map(read)).toEqual(before);
    expect(read('students').s3.name).toBe('새이름');
    expect(related).toHaveBeenCalledTimes(1);
  });
});

describe('섞일 수 있으면 아무것도 바꾸지 않는다', () => {
  const expectBlocked = async ({ all, edit }, changes, options, message) => {
    const before = all();
    await expect(edit(changes, options)).rejects.toMatchObject({ userMessage: expect.stringContaining(message) });
    expect(all()).toEqual(before);
    expect(related).not.toHaveBeenCalled();
  };

  it.each(['school', 'grade', 'class', 'number'])('기존 %s 값이 비어 있으면 막는다', async (field) => {
    const ctx = setup(testDocs(who(3), 'mine'), { students: { s3: who(3, { [field]: '' }) } });
    await expectBlocked(ctx, { number: '10' }, {}, '비어');
  });

  it('새 번호가 비어 있으면 막는다', async () => {
    await expectBlocked(setup(testDocs(who(3), 'mine')), { number: '' }, {}, '비어');
  });

  it.each(COLLECTIONS)('새 번호에 누구 것인지 모르는 %s 기록이 있으면 막는다', async (collection) => {
    const leftover = testDocs(who('10', { grade: 4, name: '전학생' }), 'left', 'gone')[collection];
    await expectBlocked(setup(testDocs(who(3), 'mine'), { [collection]: leftover }), { number: '10' }, {}, '새 번호');
  });

  it('새 번호에 식별자만 남은 교우관계 기록이 있어도 막는다', async () => {
    const ctx = setup({ relationshipResults: { old: { studentId: '한국초_4_1_10' } } });
    await expectBlocked(ctx, { number: '10' }, {}, '새 번호');
  });

  it('다른 반에 같은 번호 학생이 있으면 자료형이 달라도 막는다', async () => {
    const ctx = setup({ students: { x: who('3', { grade: 5, class: 2, name: '다른학생' }) } });
    await expectBlocked(ctx, { grade: '5', class: '2' }, { admin: true }, '이미 다른 학생');
  });

  it('지금 번호를 다른 학생도 쓰고 있으면 막는다', async () => {
    const ctx = setup(testDocs(who(3), 'mine'), { students: { twin: who('3', { name: '쌍둥이' }) } });
    await expectBlocked(ctx, { number: '10' }, {}, '같은 번호');
  });

  it('지금 번호에 다른 학생의 문서 ID가 적힌 기록이 남아 있으면 막는다', async () => {
    const ctx = setup({ kfd_tests: { old: { studentId: 's5', studentInfo: who(3, { name: '' }) } } });
    await expectBlocked(ctx, { number: '10' }, {}, '다른 학생');
  });

  it('지금 번호에 같은 학교 다른 학생의 이름이 적힌 기록이 남아 있으면 막는다', async () => {
    const ctx = setup({ sct_tests: { old: { student: who(3, { name: '학생5' }) } } });
    await expectBlocked(ctx, { number: '10' }, {}, '다른 학생');
  });

  it('교우관계 기록의 번호와 식별자가 서로 다르면 막는다', async () => {
    const docs = testDocs(who(3), 'odd').relationshipResults;
    docs['rel-odd'].studentId = '한국초_4_1_8';
    await expectBlocked(setup({ relationshipResults: docs }), { number: '10' }, {}, '다른 학생');
  });

  it('식별자는 맞지만 번호가 다른 교우관계 기록이 있어도 막는다', async () => {
    const docs = testDocs(who(8), 'odd').relationshipResults;
    docs['rel-odd'].studentId = '한국초_4_1_3';
    await expectBlocked(setup({ relationshipResults: docs }), { number: '10' }, {}, '다른 학생');
  });

  it('화면을 연 뒤 학생 정보가 이미 바뀌었으면 막는다', async () => {
    const ctx = setup(testDocs(who(3), 'mine'), { students: { s3: who(9, { name: '학생3' }) } });
    await expectBlocked(ctx, { number: '10' }, { current: { id: 's3', ...who(3), gender: '남' } }, '새로고침');
  });

  it('한 번에 저장할 수 있는 양을 넘으면 나누어 저장하지 않고 막는다', async () => {
    const docs = Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`t${i}`, { student: who(3) }]));
    await expectBlocked(setup({ sct_tests: docs }), { number: '10' }, {}, '너무 많아');
  });

  it('조회가 하나라도 실패하면 아무것도 쓰지 않는다', async () => {
    const ctx = setup(testDocs(who(3), 'mine'));
    const getDocs = async (q) => {
      if (q.path === 'relationshipResults') throw new Error('network');
      return ctx.fs.getDocs(q);
    };
    const before = ctx.all();
    await expect(ctx.edit({ number: '10' }, { deps: { getDocs } })).rejects.toThrow('network');
    expect(ctx.all()).toEqual(before);
    expect(related).not.toHaveBeenCalled();
  });
});

describe('본인 기록으로 확인되면 막지 않는다', () => {
  it('이름이 바뀐 학생의 예전 기록을 옮긴다', async () => {
    const { read, edit } = setup({ sct_tests: { old: { student: who(3, { name: '개명전이름' }) } } });
    await edit({ number: '10' });
    expect(read('sct_tests').old.student.number).toBe(10);
  });

  it('새 번호의 기록이 문서 ID로 본인 것임이 확인되면 이동을 계속한다', async () => {
    const own = { own: { studentId: 's3', studentInfo: who(10, { name: '학생3' }) } };
    const { read, edit } = setup(testDocs(who(3), 'mine'), { htp_tests: own });
    await edit({ number: '10' });
    expect(read('htp_tests')['htp-mine'].studentInfo.number).toBe(10);
  });
});

describe('중간에 실패해도 다시 저장할 수 있다', () => {
  it('감정·고민·상담 이동이 실패하면 학생과 검사는 이전 번호로 남고, 다시 저장하면 끝난다', async () => {
    const { read, edit } = setup(testDocs(who(3), 'mine'));
    related.mockRejectedValueOnce(new Error('network'));
    await expect(edit({ number: '10' })).rejects.toMatchObject({ userMessage: expect.stringContaining('같은 내용으로') });
    expect(read('students').s3.number).toBe(3);
    expect(read('sct_tests')['sct-mine'].student.number).toBe(3);

    await edit({ number: '10' });
    expect(read('students').s3.number).toBe(10);
    expect(read('sct_tests')['sct-mine'].student.number).toBe(10);
    expect(related).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 's3', number: 3 }),
      expect.objectContaining({ id: 's3', number: 10 }),
    );
  });

  it('학생 정보와 검사 기록은 하나의 일괄 쓰기로만 저장한다', async () => {
    const { fs, all, edit } = setup(testDocs(who(3), 'mine'));
    const before = all();
    const writeBatch = () => ({ ...fs.writeBatch(), commit: async () => { throw new Error('commit failed'); } });
    await expect(edit({ number: '10' }, { deps: { writeBatch } }))
      .rejects.toMatchObject({ userMessage: expect.stringContaining('같은 내용으로') });
    expect(all()).toEqual(before);
  });
});
