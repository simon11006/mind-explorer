import { describe, expect, it, vi } from 'vitest';
import {
  aiChatSessionDateConditions,
  fetchTodayAIChatSessions,
  pendingCounselingConditions,
  scheduledCounselingConditions,
  unansweredWorryConditions,
} from '../../src/data/teacher-today-repository.js';

function fakeDeps(docs = []) {
  return {
    db: { name: 'db' },
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    getDocs: vi.fn(async () => ({
      docs: docs.map((doc) => ({ id: doc.id, data: () => doc.data })),
    })),
  };
}

describe('teacher today repository', () => {
  it('builds scoped query conditions', () => {
    expect(pendingCounselingConditions({ school: 'alpha', grade: 3, class: '2' })).toEqual([
      ['status', '==', 'requested'],
      ['school', '==', 'alpha'],
      ['grade', '==', 3],
      ['class', '==', '2'],
    ]);
    expect(unansweredWorryConditions({ school: 'alpha' })).toEqual([
      ['hasTeacherReply', '==', false],
      ['school', '==', 'alpha'],
    ]);
    expect(scheduledCounselingConditions({ date: '2026-06-19', class: '2' })).toEqual([
      ['status', '==', 'scheduled'],
      ['date', '==', '2026-06-19'],
      ['class', '==', '2'],
    ]);
  });

  it('builds Korean day range conditions for AI chat sessions', () => {
    const conditions = aiChatSessionDateConditions('2026-06-19');

    expect(conditions[0][0]).toBe('startTime');
    expect(conditions[0][1]).toBe('>=');
    expect(conditions[1][0]).toBe('startTime');
    expect(conditions[1][1]).toBe('<=');
    expect(aiChatSessionDateConditions('bad-date')).toBeNull();
  });

  it('filters AI chat sessions to the selected class student id pattern', async () => {
    const deps = fakeDeps([
      { id: 'a', data: { studentId: 'alpha_3_2_5' } },
      { id: 'b', data: { studentId: 'alpha_3_1_5' } },
      { id: 'c', data: { studentId: '' } },
    ]);

    const result = await fetchTodayAIChatSessions({
      school: 'alpha',
      grade: 3,
      class: '2',
      date: '2026-06-19',
    }, deps);

    expect(result).toEqual([{ id: 'a', studentId: 'alpha_3_2_5' }]);
    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'aiChatSessions');
  });
});
