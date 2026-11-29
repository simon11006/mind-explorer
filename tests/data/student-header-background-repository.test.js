import { describe, expect, it } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { saveStudentHeaderBackground } from '../../src/data/student-header-background-repository.js';

const place = { school: 'A초', grade: '4', class: '1', number: 2 };

describe('student header background repository', () => {
  it('번호가 겹치는 학생이 있어도 본인 문서에만 저장한다', async () => {
    const fs = createFakeFirestore();
    fs.seed({ students: { a: place, b: place } });
    await expect(saveStudentHeaderBackground({ id: 'b', ...place }, 'space', fs)).resolves.toBe('space');
    const { students } = JSON.parse(fs.serialize());
    expect(students.a).toEqual(place);
    expect(students.b.headerBackground).toBe('space');
  });

  it('학생 문서 ID가 없으면 저장하지 않는다', async () => {
    const fs = createFakeFirestore();
    fs.seed({ students: { a: place } });
    await expect(saveStudentHeaderBackground(place, 'space', fs)).rejects.toThrow('Student not found');
    expect(JSON.parse(fs.serialize()).students.a).toEqual(place);
  });
});
