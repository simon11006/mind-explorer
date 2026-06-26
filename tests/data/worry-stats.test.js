import { describe, expect, it } from 'vitest';
import { computeWorryStats } from '../../src/data/worry-stats.js';

describe('computeWorryStats', () => {
  it('returns zero stats for empty array', () => {
    expect(computeWorryStats([])).toEqual({ total: 0, unanswered: 0, solved: 0, comments: 0 });
  });

  it('returns zero stats for non-array input', () => {
    expect(computeWorryStats(null)).toEqual({ total: 0, unanswered: 0, solved: 0, comments: 0 });
    expect(computeWorryStats(undefined)).toEqual({ total: 0, unanswered: 0, solved: 0, comments: 0 });
  });

  it('counts total posts correctly', () => {
    const posts = [{ id: '1' }, { id: '2' }, { id: '3' }];
    expect(computeWorryStats(posts).total).toBe(3);
  });

  it('counts solved posts', () => {
    const posts = [
      { id: '1', solved: true },
      { id: '2', solved: false },
      { id: '3' },
    ];
    expect(computeWorryStats(posts).solved).toBe(1);
  });

  it('post with no comments is unanswered', () => {
    const posts = [{ id: '1', solved: false, comments: [] }];
    expect(computeWorryStats(posts).unanswered).toBe(1);
  });

  it('post with no comments field is unanswered', () => {
    const posts = [{ id: '1', solved: false }];
    expect(computeWorryStats(posts).unanswered).toBe(1);
  });

  it('post with only student comment is unanswered', () => {
    const posts = [{ id: '1', solved: false, comments: [{ authorName: '학생', isTeacher: false }] }];
    expect(computeWorryStats(posts).unanswered).toBe(1);
  });

  it('post with teacher comment (isTeacher=true) is NOT unanswered', () => {
    const posts = [{ id: '1', solved: false, comments: [{ isTeacher: true }] }];
    expect(computeWorryStats(posts).unanswered).toBe(0);
  });

  it('post with 담임선생님 author is NOT unanswered', () => {
    const posts = [{ id: '1', solved: false, comments: [{ authorName: '담임선생님' }] }];
    expect(computeWorryStats(posts).unanswered).toBe(0);
  });

  it('solved post is not counted as unanswered even with no comments', () => {
    const posts = [{ id: '1', solved: true, comments: [] }];
    expect(computeWorryStats(posts).unanswered).toBe(0);
  });

  it('counts total comments across all posts', () => {
    const posts = [
      { id: '1', comments: [{ text: 'a' }, { text: 'b' }] },
      { id: '2', comments: [{ text: 'c' }] },
      { id: '3' },
    ];
    expect(computeWorryStats(posts).comments).toBe(3);
  });

  it('combined scenario', () => {
    const posts = [
      { id: '1', solved: true, comments: [{ isTeacher: true }, { authorName: '학생' }] },
      { id: '2', solved: false, comments: [] },
      { id: '3', solved: false, comments: [{ authorName: '담임선생님' }] },
      { id: '4', solved: false, comments: [{ authorName: '학생' }] },
    ];
    const stats = computeWorryStats(posts);
    expect(stats.total).toBe(4);
    expect(stats.solved).toBe(1);
    expect(stats.unanswered).toBe(2); // posts 2 and 4 (3 has teacher comment)
    expect(stats.comments).toBe(4);
  });
});
