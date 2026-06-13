import { describe, it, expect } from 'vitest';
import { filterDocsForStudent } from '../../src/tests/teacher-drawing-loader.js';

describe('filterDocsForStudent — 학교 쿼리 결과를 학생으로 좁힘(순수)', () => {
  const docs = [
    { id: 'a', student: { school: 'S초', grade: 3, class: 1, number: 7 } },
    { id: 'b', student: { school: 'S초', grade: 3, class: 1, number: 8 } },
    { id: 'c', student: { school: 'S초', grade: 4, class: 1, number: 7 } },
    { id: 'd', student: { school: 'S초', grade: 3, class: 1, number: 7 } }, // 같은 학생 다른 기록
  ];

  it('학년/반/번호가 모두 일치하는 문서만', () => {
    const r = filterDocsForStudent(docs, { grade: 3, class: 1, number: 7 });
    expect(r.map(d => d.id)).toEqual(['a', 'd']);
  });

  it('숫자/문자 타입 차이를 흡수(String 정규화)', () => {
    const r = filterDocsForStudent(docs, { grade: '3', class: '1', number: '7' });
    expect(r.map(d => d.id)).toEqual(['a', 'd']);
  });

  it('일치 없음 → 빈 배열', () => {
    expect(filterDocsForStudent(docs, { grade: 9, class: 9, number: 9 })).toEqual([]);
  });

  it('student 누락 문서/비배열 입력도 안전', () => {
    expect(filterDocsForStudent([{ id: 'x' }], { grade: 3, class: 1, number: 7 })).toEqual([]);
    expect(filterDocsForStudent(null, {})).toEqual([]);
  });
});
