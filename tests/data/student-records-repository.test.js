import { describe, expect, it, vi } from 'vitest';
import {
  fetchRecordsByConditionSets,
  fetchStudentRecordTests,
  studentRecordConditionSets,
  studentRecordIdentity,
} from '../../src/data/student-records-repository.js';

function fakeDeps(resultsByCall = []) {
  let callIndex = 0;
  return {
    db: { name: 'db' },
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    getDocs: vi.fn(async () => {
      const docs = resultsByCall[callIndex++] || [];
      return {
        docs: docs.map((doc) => ({ id: doc.id, data: () => doc.data })),
      };
    }),
  };
}

describe('student records repository', () => {
  it('normalizes student identity and condition sets', () => {
    const student = { school: 'A초', grade: 3, class: '2반', number: 5 };

    expect(studentRecordIdentity(student)).toEqual({
      school: 'A초',
      grade: 3,
      class: '2반',
      number: 5,
      numberStr: '5',
      studentId: 'A초_3_2반_5',
    });
    expect(studentRecordConditionSets(student).sct.collection).toBe('sct_tests');
    expect(studentRecordConditionSets(student).personality.conditionSets[0]).toEqual([
      ['studentId', 'A초_3_2반_5'],
    ]);
  });

  it('deduplicates records across fallback condition sets', async () => {
    const deps = fakeDeps([
      [{ id: 'a', data: { value: 1 } }],
      [{ id: 'a', data: { value: 1 } }, { id: 'b', data: { value: 2 } }],
    ]);

    const result = await fetchRecordsByConditionSets('x', [
      [['grade', 3]],
      [['grade', '3']],
    ], deps);

    expect(result).toEqual([
      { id: 'a', value: 1 },
      { id: 'b', value: 2 },
    ]);
    expect(deps.getDocs).toHaveBeenCalledTimes(2);
  });

  it('fetches all student test record groups', async () => {
    const deps = fakeDeps(Array.from({ length: 17 }, (_, index) => [
      { id: `r${index}`, data: { index } },
    ]));

    const result = await fetchStudentRecordTests({
      school: 'A초',
      grade: 3,
      class: '2반',
      number: 5,
    }, deps);

    expect(Object.keys(result).sort()).toEqual([
      'htp',
      'kfd',
      'personality',
      'pitr',
      'relationship',
      'sct',
      'worry',
    ].sort());
    expect(result.sct.length).toBeGreaterThan(0);
    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'sct_tests');
  });
});
