import { describe, expect, it } from 'vitest';
import { buildClassExplorerRanking } from '../../src/data/class-explorer-ranking.js';

const identity = { school: '한국초', grade: '4', class: '1' };
const students = [
  { school: '한국초', grade: 4, class: 1, number: 1, name: '권율' },
  { school: '한국초', grade: '4', class: '1', number: '2', name: '지우' },
  { school: '한국초', grade: '4', class: '2', number: '3', name: '다른반' },
];

describe('class explorer ranking', () => {
  it('sums the existing XP rules and excludes students outside the class', () => {
    const rows = buildClassExplorerRanking(students, {
      emotions: [
        { school: '한국초', grade: '4', class: '1', studentNumber: 1 },
        { school: '한국초', grade: '4', class: '1', studentNumber: 1 },
      ],
      sct: [{ student: { school: '한국초', grade: '4', class: '1', number: 1 } }],
      words: [{ school: '한국초', grade: '4', class: '1', studentNumber: 1, words: { 행복해: 'x', 슬퍼: 'x' } }],
      worry: [{ school: '한국초', grade: '4', class: '1', studentNumber: 2 }],
      badges: [{ school: '한국초', grade: '4', class: '1', studentNumber: 2, badges: [{}, {}] }],
    }, identity);

    expect(rows.map((row) => [row.name, row.totalXp, row.rank])).toEqual([
      ['권율', 60, 1],
      ['지우', 55, 2],
    ]);
  });

  it('gives equal XP the same rank', () => {
    const rows = buildClassExplorerRanking(students, {}, identity);
    expect(rows.map((row) => row.rank)).toEqual([1, 1]);
  });
});
