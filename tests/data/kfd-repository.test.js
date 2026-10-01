import { describe, it, expect, vi } from 'vitest';
import { buildKfdTestPayload, saveKfdTest, fetchKfdTestHistory } from '../../src/data/kfd-repository.js';

const user = { id: 'u1', school: '한국초', grade: 4, class: 1, number: 1, name: '권율' };

describe('kfd-repository', () => {
  it('페이로드가 htp_tests 호환 스키마를 갖는다', () => {
    const p = buildKfdTestPayload({ user, drawing: 'data:image/png;base64,x', answers: [{ id: 'q', question: 'q', answer: 'a' }], analysis: { greeting: 'hi' } });
    expect(p.studentInfo).toEqual({ school: '한국초', grade: 4, class: 1, number: 1, name: '권율' });
    expect(p.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(p.timestamp).toBe(p.createdAt);
    expect(p.drawing).toContain('data:image');
    expect(p.questionsAndAnswers).toBe(p.answers);
  });
  it('saveKfdTest는 kfd 타입으로 createTestResult를 호출한다', async () => {
    const addDoc = vi.fn().mockResolvedValue({ id: 'new1' });
    const deps = { db: {}, collection: vi.fn((db, name) => name), addDoc };
    const id = await saveKfdTest({ user, drawing: 'd', answers: [], analysis: null }, deps);
    expect(deps.collection).toHaveBeenCalledWith({}, 'kfd_tests');
    expect(id).toBe('new1');
  });

  it('유효한 KFD 기록 수와 최신 검사를 함께 반환한다', async () => {
    const docs = [
      { id: 'old', drawing: 'old-drawing', timestamp: '2026-07-01T00:00:00.000Z' },
      { id: 'empty', drawing: '', timestamp: '2026-07-03T00:00:00.000Z' },
      { id: 'latest', drawing: 'latest-drawing', timestamp: '2026-07-02T00:00:00.000Z' },
    ];
    const deps = {
      db: {},
      collection: vi.fn((db, name) => name),
      query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
      where: vi.fn((...condition) => condition),
      getDocs: vi.fn().mockResolvedValue({
        docs: docs.map(({ id, ...data }) => ({ id, data: () => data })),
      }),
    };

    const history = await fetchKfdTestHistory(user, deps);

    expect(history.count).toBe(2);
    expect(history.test.id).toBe('latest');
    expect(history.tests.map((t) => t.id)).toEqual(['latest', 'old']); // 최신순, 빈 문서 제외
  });
});
