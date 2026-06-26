/**
 * Pure stats computation for worry posts (teacher view).
 * Extracted from useTeacherWorryBoardData so it can be unit-tested
 * without a React context or live Firestore.
 */

export function computeWorryStats(posts) {
  if (!Array.isArray(posts)) return { total: 0, unanswered: 0, solved: 0, comments: 0 };

  const total = posts.length;
  const solved = posts.filter(p => p.solved === true).length;
  const unanswered = posts.filter(p => {
    if (p.solved) return false;
    if (!p.comments || p.comments.length === 0) return true;
    return !p.comments.some(c => c.isTeacher === true || c.authorName === '담임선생님');
  }).length;
  const comments = posts.reduce((sum, p) => sum + (p.comments ? p.comments.length : 0), 0);

  return { total, unanswered, solved, comments };
}
