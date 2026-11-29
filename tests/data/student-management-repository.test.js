import { describe, it, expect, vi } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import {
  generateDefaultPassword,
  generateRandomPassword,
  findDuplicateStudentNumber,
  saveStudentEdit,
  formatDeleteSummary,
  parseStudentCsv,
  saveBulkStudents,
} from '../../src/data/student-management-repository.js';

describe('generateDefaultPassword / generateRandomPassword', () => {
  it('produces a 6-digit numeric password', () => {
    expect(generateDefaultPassword()).toMatch(/^\d{6}$/);
    expect(generateRandomPassword()).toMatch(/^\d{6}$/);
  });
});

describe('findDuplicateStudentNumber', () => {
  const students = [
    { id: 'a', number: 1, school: 'S', grade: '4', class: '1' },
    { id: 'b', number: 2, school: 'S', grade: '4', class: '1' },
  ];

  it('finds a student with the same number in the same class, excluding self', () => {
    const dup = findDuplicateStudentNumber(students, 'b', 1, { school: 'S', grade: '4', class: '1' });
    expect(dup.id).toBe('a');
  });

  it('returns undefined when no duplicate exists', () => {
    const dup = findDuplicateStudentNumber(students, 'b', 3, { school: 'S', grade: '4', class: '1' });
    expect(dup).toBeUndefined();
  });
});

describe('saveStudentEdit', () => {
  const seedStudent = () => {
    const { id, ...student } = currentStudent;
    const fs = createFakeFirestore();
    fs.seed({ students: { [id]: student } });
    const saved = () => JSON.parse(fs.serialize()).students[id];
    return { fs, saved };
  };
  const currentStudent = { id: 's1', name: '김철수', number: 1, gender: '남', school: 'S', grade: '4', class: '1' };

  it('updates only name/number/gender for a non-admin teacher', async () => {
    const { fs, saved } = seedStudent();
    const result = await saveStudentEdit(
      currentStudent,
      { name: '김철수', number: '2', gender: '남', school: 'T', grade: '5', class: '2' },
      false,
      fs,
    );
    expect(saved()).toMatchObject({ name: '김철수', number: 2, gender: '남', school: 'S', grade: '4', class: '1' });
    expect(saved().updatedAt).toBeDefined();
    expect(result.relatedDataChanged).toBe(true); // number changed
  });

  it('allows school/grade/class changes only in admin mode', async () => {
    const { fs, saved } = seedStudent();
    await saveStudentEdit(
      currentStudent,
      { name: '김철수', number: '1', gender: '남', school: 'T', grade: '5', class: '2', newPassword: '999999' },
      true,
      fs,
    );
    expect(saved()).toMatchObject({ school: 'T', grade: '5', class: '2', number: 1, password: '999999' });
  });

  it('includes password only when a new one is provided', async () => {
    const updateStudentById = vi.fn().mockResolvedValue(undefined);
    const currentStudent = { id: 's1', name: '김철수', number: 1, gender: '남', school: 'S', grade: '4', class: '1' };
    const result = await saveStudentEdit(currentStudent, { name: '김철수', number: '1', gender: '남', newPassword: '999999' }, false, { updateStudentById });
    expect(updateStudentById).toHaveBeenCalledWith('s1', expect.objectContaining({ password: '999999' }), expect.anything());
    expect(result.passwordChanged).toBe(true);
  });
});

describe('formatDeleteSummary', () => {
  it('sums all deleted counts into the message', () => {
    const msg = formatDeleteSummary({ sctTests: 1, htpTests: 2, emotions: 3, worryPosts: 4 });
    expect(msg).toContain('10개');
    expect(formatDeleteSummary({ sctTests: 1, pitrTests: 2, kfdTests: 3 })).toContain('6개');
  });
});

describe('parseStudentCsv', () => {
  const scope = { school: '한국초', grade: '4', class: '1' };

  it('skips a header row when detected', () => {
    const csv = '번호,이름,성별,비밀번호\n1,김철수,남,1234';
    const students = parseStudentCsv(csv, scope);
    expect(students).toHaveLength(1);
    expect(students[0].name).toBe('김철수');
  });

  it('parses rows without a header', () => {
    const csv = '1,김철수,남,1234\n2,이영희,여,5678';
    const students = parseStudentCsv(csv, scope);
    expect(students).toHaveLength(2);
    expect(students[1].number).toBe(2);
  });

  it('generates a default password when column is missing', () => {
    const csv = '1,김철수';
    const students = parseStudentCsv(csv, scope);
    expect(students[0].password).toMatch(/^\d{6}$/);
  });

  it('skips rows with invalid number or empty name', () => {
    const csv = 'abc,김철수\n1,';
    const students = parseStudentCsv(csv, scope);
    expect(students).toHaveLength(0);
  });
});

describe('saveBulkStudents', () => {
  it('throws when a student number already exists', async () => {
    const createStudent = vi.fn();
    const existing = [{ number: 1 }];
    await expect(saveBulkStudents([{ number: 1, name: 'X' }], existing, { createStudent })).rejects.toThrow('이미 존재');
  });

  it('creates students sequentially and returns them with new ids', async () => {
    const createStudent = vi.fn()
      .mockResolvedValueOnce({ id: 'a' })
      .mockResolvedValueOnce({ id: 'b' });
    const saved = await saveBulkStudents([{ number: 1, name: 'A' }, { number: 2, name: 'B' }], [], { createStudent });
    expect(saved).toEqual([{ id: 'a', number: 1, name: 'A' }, { id: 'b', number: 2, name: 'B' }]);
  });
});
