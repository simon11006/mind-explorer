/**
 * Pure helpers for filtering emotion records into date-range buckets used by the
 * emotion-history tab.  All functions take explicit `now` / `viewDate` so they
 * can be tested without mocking Date.
 */

/**
 * Split a flat list of emotion records into the three subsets the emotion-history
 * tab needs.
 *
 * @param {Array<{date: string}>} records - raw emotion records from Firestore
 * @param {Date} now  - reference "today" (injected for testability)
 * @param {Date} viewDate - the month currently shown in the calendar
 * @returns {{ allEmotions, currentMonthEmotions, recentMonthEmotions }}
 */
export function filterEmotionsByDateRanges(records, now, viewDate) {
  const sixMonthsAgo = new Date(now);
  sixMonthsAgo.setMonth(now.getMonth() - 6);

  const oneMonthAgo = new Date(now);
  oneMonthAgo.setMonth(now.getMonth() - 1);

  const startOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const endOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0);

  const allEmotions = records.filter(r => new Date(r.date) >= sixMonthsAgo);
  const currentMonthEmotions = allEmotions.filter(r => {
    const d = new Date(r.date);
    return d >= startOfMonth && d <= endOfMonth;
  });
  const recentMonthEmotions = allEmotions.filter(r => new Date(r.date) >= oneMonthAgo);

  return { allEmotions, currentMonthEmotions, recentMonthEmotions };
}
