import { describe, it, expect } from 'vitest';
import { mapSnapshot } from '../../src/data/repository.js';

// Firestore QuerySnapshot 흉내: forEach((doc)=>...) + doc.id + doc.data()
function fakeSnapshot(docs) {
  return {
    forEach(cb) {
      docs.forEach((d) => cb({ id: d.id, data: () => d.data }));
    },
  };
}

describe('mapSnapshot (gtFetch 공통 매핑 고정)', () => {
  it('각 문서를 { id, ...data } 로 변환', () => {
    const snap = fakeSnapshot([
      { id: 'a', data: { school: 'S', score: 7 } },
      { id: 'b', data: { school: 'T', score: 3 } },
    ]);
    expect(mapSnapshot(snap)).toEqual([
      { id: 'a', school: 'S', score: 7 },
      { id: 'b', school: 'T', score: 3 },
    ]);
  });
  it('빈 스냅샷 → 빈 배열', () => {
    expect(mapSnapshot(fakeSnapshot([]))).toEqual([]);
  });
  it('data.id가 있으면 doc.id를 덮는다 (현재 { id: doc.id, ...data } 전개 동작 그대로 고정)', () => {
    const snap = fakeSnapshot([{ id: 'docId', data: { id: 'dataId', x: 1 } }]);
    expect(mapSnapshot(snap)).toEqual([{ id: 'dataId', x: 1 }]);
  });
});
