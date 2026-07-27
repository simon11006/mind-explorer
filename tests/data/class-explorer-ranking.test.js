import { describe, expect, it } from 'vitest';
import { buildClassExplorerRanking, buildExplorerRankings } from '../../src/data/class-explorer-ranking.js';
import { badgeXp } from '../../src/data/badge-catalog.js';
import { XP_RULES } from '../../src/data/student-xp.js';
import { XP_RULES } from '../../src/data/student-xp.js';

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
      // 카드 경험치는 난이도별로 다르므로(badge-catalog.js) 실제 type을 넣는다.
      badges: [{ school: '한국초', grade: '4', class: '1', studentNumber: 2, badges: [{ type: 'first-step' }, { type: 'total-10-days' }] }],
    }, identity);

    // 지우: 고민글 1건(worryPost 5) + 카드 2장(난이도별 경험치).
    // 카탈로그의 경험치 값이 바뀌어도 이 기대값이 따라가도록 badgeXp로 계산한다.
    const jiwooBadgeXp = badgeXp('first-step') + badgeXp('total-10-days');
    expect(rows.map((row) => [row.name, row.totalXp, row.rank])).toEqual([
      ['권율', 60, 1],
      ['지우', XP_RULES.worryPost + jiwooBadgeXp, 2],
    ]);
  });

  it('gives equal XP the same rank', () => {
    const rows = buildClassExplorerRanking(students, {}, identity);
    expect(rows.map((row) => row.rank)).toEqual([1, 1]);
  });

  it('includes worry visits, posts, comments, and selected-comment bonuses', () => {
    const rows = buildClassExplorerRanking([
      { id: 'student-1', school: '한국초', grade: 4, class: 1, number: 1, name: '권율' },
      { id: 'student-2', school: '한국초', grade: 4, class: 1, number: 2, name: '지우' },
    ], {
      worry: [{
        school: '한국초', grade: '4', class: '1', studentNumber: 1, authorId: 'student-1',
        comments: [{ authorId: 'student-2', liked: true }],
      }],
      dailyActivities: [{
        school: '한국초', grade: '4', class: '1', studentNumber: 1,
        studentId: 'student-1', activity: 'worryVisit', date: '2026-07-17',
      }],
    }, identity);

    expect(rows.map((row) => [row.name, row.totalXp])).toEqual([
      ['권율', XP_RULES.worryVisit + XP_RULES.worryPost],
      ['지우', XP_RULES.worryComment + XP_RULES.worryCommentSelected],
    ]);
  });

  it('builds class, grade, and school rankings without mixing students who share a number', () => {
    const schoolStudents = [
      { school: 'Sample School', grade: 4, class: 1, number: 1, name: 'Me' },
      { school: 'Sample School', grade: 4, class: 2, number: 1, name: 'Same Number' },
      { school: 'Sample School', grade: 5, class: 1, number: 1, name: 'Other Grade' },
      { school: 'Other School', grade: 4, class: 1, number: 1, name: 'Other School' },
    ];
    const rankings = buildExplorerRankings(schoolStudents, {
      emotions: [
        { school: 'Sample School', grade: 4, class: 1, studentNumber: 1 },
        { school: 'Sample School', grade: 4, class: 2, studentNumber: 1 },
        { school: 'Sample School', grade: 4, class: 2, studentNumber: 1 },
        { school: 'Sample School', grade: 5, class: 1, studentNumber: 1 },
        { school: 'Sample School', grade: 5, class: 1, studentNumber: 1 },
        { school: 'Sample School', grade: 5, class: 1, studentNumber: 1 },
      ],
    }, { school: 'Sample School', grade: 4, class: 1 });

    expect(rankings.class.map((row) => row.name)).toEqual(['Me']);
    expect(rankings.grade.map((row) => [row.name, row.totalXp])).toEqual([
      ['Same Number', 20],
      ['Me', 10],
    ]);
    expect(rankings.school.map((row) => [row.name, row.totalXp])).toEqual([
      ['Other Grade', 30],
      ['Same Number', 20],
      ['Me', 10],
    ]);
  });
});
