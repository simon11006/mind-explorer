function toTime(value) {
  if (!value) return 0;
  const date = value && typeof value.toDate === 'function' ? value.toDate() : new Date(value);
  const time = date.getTime();
  return Number.isNaN(time) ? 0 : time;
}

export function recentEmotionDiaryEntries(emotions = [], limit = 30) {
  return [...emotions]
    .sort((a, b) => toTime(b.date) - toTime(a.date))
    .slice(0, limit);
}
