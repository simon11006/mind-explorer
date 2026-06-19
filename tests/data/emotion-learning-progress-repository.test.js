import { describe, expect, it, vi } from 'vitest';
import {
  EMOTION_LEARNING_PROGRESS_COLLECTION,
  fetchClassEmotionLearningProgress,
  fetchStudentEmotionLearningProgress,
  saveEmotionLearningProgressRecord,
} from '../../src/data/emotion-learning-progress-repository.js';

function fakeDeps(docs = []) {
  return {
    db: { name: 'db' },
    doc: vi.fn((...args) => ({ kind: 'doc', args })),
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    getDocs: vi.fn(async () => ({
      forEach(callback) {
        docs.forEach((data) => callback({ data: () => data }));
      },
    })),
    setDoc: vi.fn(async () => undefined),
  };
}

describe('emotion learning progress repository', () => {
  it('saves a passed quiz result with deterministic document id and merge semantics', async () => {
    const deps = fakeDeps();

    await saveEmotionLearningProgressRecord({
      school: 'A초',
      grade: 3,
      class: '2반',
      number: 5,
      name: '민준',
      level: 4,
      quizTotal: 5,
      quizCorrect: 4,
      now: '2026-06-19T00:00:00.000Z',
    }, deps);

    expect(deps.doc).toHaveBeenCalledWith(
      deps.db,
      EMOTION_LEARNING_PROGRESS_COLLECTION,
      'A초_3_2반_5_L4'
    );
    expect(deps.setDoc).toHaveBeenCalledWith(
      { kind: 'doc', args: [deps.db, EMOTION_LEARNING_PROGRESS_COLLECTION, 'A초_3_2반_5_L4'] },
      expect.objectContaining({
        school: 'A초',
        studentNumber: 5,
        studentName: '민준',
        level: 4,
        passed: true,
      }),
      { merge: true }
    );
  });

  it('fetches progress records for one student', async () => {
    const deps = fakeDeps([{ level: 2 }, { level: 3 }]);

    const result = await fetchStudentEmotionLearningProgress({
      school: 'A초',
      grade: 3,
      class: '2반',
      number: 5,
    }, deps);

    expect(result).toEqual([{ level: 2 }, { level: 3 }]);
    expect(deps.collection).toHaveBeenCalledWith(deps.db, EMOTION_LEARNING_PROGRESS_COLLECTION);
    expect(deps.where.mock.calls).toEqual([
      ['school', '==', 'A초'],
      ['grade', '==', 3],
      ['class', '==', '2반'],
      ['studentNumber', '==', 5],
    ]);
  });

  it('fetches progress records for a class', async () => {
    const deps = fakeDeps([{ studentName: '가' }]);

    const result = await fetchClassEmotionLearningProgress({
      school: 'A초',
      grade: 3,
      class: '2반',
    }, deps);

    expect(result).toEqual([{ studentName: '가' }]);
    expect(deps.where.mock.calls).toEqual([
      ['school', '==', 'A초'],
      ['grade', '==', 3],
      ['class', '==', '2반'],
    ]);
  });
});
