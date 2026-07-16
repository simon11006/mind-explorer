import { describe, it, expect, vi } from 'vitest';
import {
  CLASS_MISSIONS_COLLECTION,
  fetchClassMissions,
  createClassMission,
  deleteClassMission,
} from '../../src/data/class-missions-repository.js';

function makeFakeDeps(docs) {
  const calls = { where: [], added: [], deleted: [] };
  const deps = {
    db: { __db: true },
    collection: vi.fn((db, name) => ({ name })),
    query: vi.fn((ref, ...conds) => ({ ref, conds })),
    where: vi.fn((field, op, value) => {
      calls.where.push([field, op, value]);
      return { field, op, value };
    }),
    getDocs: vi.fn(async () => ({
      docs: docs.map((d, i) => ({ id: d.id || `doc${i}`, data: () => d })),
    })),
    addDoc: vi.fn(async (ref, data) => {
      calls.added.push({ ref, data });
      return { id: 'new-id' };
    }),
    doc: vi.fn((db, name, id) => ({ name, id })),
    deleteDoc: vi.fn(async (ref) => {
      calls.deleted.push(ref);
    }),
  };
  return { deps, calls };
}

describe('class-missions-repository', () => {
  it('fetchClassMissions: school로 쿼리하고 grade/class는 문자열 비교로 필터', async () => {
    const { deps, calls } = makeFakeDeps([
      { id: 'a', school: '한국초', grade: 4, class: '1', testId: 'sct', dueDate: '2026-07-12' },
      { id: 'b', school: '한국초', grade: '4', class: 1, testId: 'htp', dueDate: '2026-07-11' },
      { id: 'c', school: '한국초', grade: '5', class: '1', testId: 'sct', dueDate: '2026-07-13' },
    ]);
    const missions = await fetchClassMissions({ school: '한국초', grade: '4', class: 1 }, deps);

    expect(calls.where).toEqual([['school', '==', '한국초']]);
    expect(missions.map((m) => m.id)).toEqual(['b', 'a']); // dueDate 오름차순, 다른 학년 제외
  });

  it('fetchClassMissions: 학급 정보가 없으면 빈 배열', async () => {
    const { deps } = makeFakeDeps([]);
    expect(await fetchClassMissions({ school: '', grade: '4', class: '1' }, deps)).toEqual([]);
    expect(deps.getDocs).not.toHaveBeenCalled();
  });

  it('createClassMission: addDoc payload 구성', async () => {
    const { deps, calls } = makeFakeDeps([]);
    const id = await createClassMission({
      school: '한국초',
      grade: '4',
      class: '1',
      testId: 'sct',
      message: '해보자',
      dueDate: '2026-07-12',
      startDate: '2026-07-10',
      now: '2026-07-10T09:00:00.000Z',
    }, deps);

    expect(id).toBe('new-id');
    expect(calls.added).toHaveLength(1);
    expect(calls.added[0].data).toEqual({
      school: '한국초',
      grade: '4',
      class: '1',
      type: 'test',
      testId: 'sct',
      title: '',
      url: '',
      message: '해보자',
      startDate: '2026-07-10',
      dueDate: '2026-07-12',
      createdAt: '2026-07-10T09:00:00.000Z',
    });
    expect(calls.added[0].ref).toEqual({ name: CLASS_MISSIONS_COLLECTION });
  });

  it('createClassMission: 추천 사이트 payload 구성', async () => {
    const { deps, calls } = makeFakeDeps([]);
    await createClassMission({
      school: '한국초', grade: '4', class: '1', type: 'link',
      title: '어린이과학관', url: 'https://example.com/', dueDate: '2026-07-20',
      now: '2026-07-10T09:00:00.000Z',
    }, deps);

    expect(calls.added[0].data).toMatchObject({
      type: 'link', testId: '', title: '어린이과학관', url: 'https://example.com/',
    });
  });

  it('createClassMission: 필수 필드 누락 시 에러', async () => {
    const { deps } = makeFakeDeps([]);
    await expect(createClassMission({ school: '', grade: '4', class: '1', testId: 'sct', dueDate: '2026-07-12' }, deps))
      .rejects.toThrow();
    await expect(createClassMission({ school: 'x', grade: '4', class: '1', testId: '', dueDate: '2026-07-12' }, deps))
      .rejects.toThrow();
  });

  it('deleteClassMission: doc 참조로 deleteDoc 호출', async () => {
    const { deps, calls } = makeFakeDeps([]);
    await deleteClassMission('m1', deps);
    expect(calls.deleted).toEqual([{ name: CLASS_MISSIONS_COLLECTION, id: 'm1' }]);
  });
});
