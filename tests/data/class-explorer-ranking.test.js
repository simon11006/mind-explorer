import { describe, expect, it } from 'vitest';
import {
  buildClassExplorerRanking,
  buildExplorerRankings,
  buildMonthlyClassRanking,
} from '../../src/data/class-explorer-ranking.js';
import { badgeXp } from '../../src/data/badge-catalog.js';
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

// "이달의 순위"(2026-08-26): 반 안에서 이번 달 활동만 집계한다. 날짜 필드가
// 출처마다 제각각이라(emotions.date, sct.date/createdAt, worry.date, badges[].earned,
// words[name]=ymd, learning.completedAt, dailyActivities.date) 항목별로 확인한다.
describe('buildMonthlyClassRanking — 이달의 순위', () => {
  const monthlyStudents = [
    { school: '한국초', grade: '4', class: '1', number: '1', name: '권율' },
    { school: '한국초', grade: '4', class: '1', number: '2', name: '지우' },
  ];
  const MONTH = '2026-08';

  it('감정 기록·검사는 이번 달 것만 센다', () => {
    const rows = buildMonthlyClassRanking(monthlyStudents, {
      emotions: [
        { school: '한국초', grade: '4', class: '1', studentNumber: 1, date: '2026-08-05' },
        { school: '한국초', grade: '4', class: '1', studentNumber: 1, date: '2026-07-30' },
      ],
      sct: [
        { student: { school: '한국초', grade: '4', class: '1', number: 2 }, date: '2026-08-01' },
      ],
    }, { school: '한국초', grade: '4', class: '1' }, MONTH);

    expect(rows.map((row) => [row.name, row.totalXp])).toEqual(
      expect.arrayContaining([
        ['권율', XP_RULES.emotionRecord],
        ['지우', XP_RULES.testComplete],
      ]),
    );
  });

  it('고민글은 지난달, 댓글은 이번 달이면 댓글만 이번 달 순위에 잡힌다', () => {
    // 실제 댓글 객체는 authorId만 갖는다(worry-post-actions.js) — 학생 식별은
    // roster의 actorId(=id)로 맞춰야 한다.
    const roster = [
      { school: '한국초', grade: '4', class: '1', number: '1', name: '권율', id: 'student-1' },
      { school: '한국초', grade: '4', class: '1', number: '2', name: '지우', id: 'student-2' },
    ];
    const rows = buildMonthlyClassRanking(roster, {
      worry: [{
        school: '한국초', grade: '4', class: '1', studentNumber: 1, authorId: 'student-1', date: '2026-07-20',
        comments: [{ authorId: 'student-2', date: '2026-08-03' }],
      }],
    }, { school: '한국초', grade: '4', class: '1' }, MONTH);

    expect(rows.find((row) => row.name === '권율').totalXp).toBe(0);
    expect(rows.find((row) => row.name === '지우').totalXp).toBe(XP_RULES.worryComment);
  });

  it('고민망원경 방문은 날짜로 이번 달만 잡는다', () => {
    const rows = buildMonthlyClassRanking(monthlyStudents, {
      dailyActivities: [
        { school: '한국초', grade: '4', class: '1', studentNumber: 1, activity: 'worryVisit', date: '2026-08-10' },
        { school: '한국초', grade: '4', class: '1', studentNumber: 2, activity: 'worryVisit', date: '2026-07-10' },
      ],
    }, { school: '한국초', grade: '4', class: '1' }, MONTH);

    expect(rows.find((row) => row.name === '권율').totalXp).toBe(XP_RULES.worryVisit);
    expect(rows.find((row) => row.name === '지우').totalXp).toBe(0);
  });

  it('감정 단어는 그 학생 학습 기록 중 이번 달에 배운 단어 수만 센다', () => {
    const rows = buildMonthlyClassRanking(monthlyStudents, {
      words: [{
        school: '한국초', grade: '4', class: '1', studentNumber: 1,
        words: { 행복해: '2026-08-01', 슬퍼: '2026-08-02', 화가나: '2026-07-15' },
      }],
    }, { school: '한국초', grade: '4', class: '1' }, MONTH);

    expect(rows.find((row) => row.name === '권율').totalXp).toBe(XP_RULES.learnedWord * 2);
  });

  it('레벨 통과는 완료 시각(completedAt)이 이번 달일 때만 센다', () => {
    const rows = buildMonthlyClassRanking(monthlyStudents, {
      learning: [
        { school: '한국초', grade: '4', class: '1', studentNumber: 1, passed: true, completedAt: '2026-08-12T00:00:00.000Z' },
        { school: '한국초', grade: '4', class: '1', studentNumber: 2, passed: true, completedAt: '2026-07-01T00:00:00.000Z' },
      ],
    }, { school: '한국초', grade: '4', class: '1' }, MONTH);

    expect(rows.find((row) => row.name === '권율').totalXp).toBe(XP_RULES.learningLevelPassed);
    expect(rows.find((row) => row.name === '지우').totalXp).toBe(0);
  });

  it('성장 카드는 획득일(earned)이 이번 달인 카드만 경험치로 센다', () => {
    const rows = buildMonthlyClassRanking(monthlyStudents, {
      badges: [{
        school: '한국초', grade: '4', class: '1', studentNumber: 1,
        badges: [
          { type: 'first-step', earned: '2026-08-04T00:00:00.000Z' },
          { type: 'total-10-days', earned: '2026-07-20T00:00:00.000Z' },
        ],
      }],
    }, { school: '한국초', grade: '4', class: '1' }, MONTH);

    expect(rows.find((row) => row.name === '권율').totalXp).toBe(badgeXp('first-step'));
  });

  it('다른 반 학생은 이달의 순위에도 섞이지 않는다', () => {
    const rows = buildMonthlyClassRanking([
      ...monthlyStudents,
      { school: '한국초', grade: '4', class: '2', number: '9', name: '다른반' },
    ], {
      emotions: [{ school: '한국초', grade: '4', class: '2', studentNumber: 9, date: '2026-08-01' }],
    }, { school: '한국초', grade: '4', class: '1' }, MONTH);

    expect(rows.map((row) => row.name)).toEqual(['권율', '지우']);
  });
});
