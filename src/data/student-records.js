export const STUDENT_RECORD_TESTS = [
  { id: 'sct', label: '생각 탐험수첩', icon: '📝' },
  { id: 'htp', label: '마음 그림여행', icon: '🎨' },
  { id: 'pitr', label: '빗속의 나', icon: '🌧️' },
  { id: 'kfd', label: '우리 가족', icon: '🏡' },
  { id: 'personality', label: '성격돋보기', icon: '🔍' },
  { id: 'relationship', label: '교우관계지도', icon: '🤝' },
  { id: 'worry', label: '고민 망원경', icon: '👀' },
];

function toTime(value) {
  if (!value) return 0;
  if (value && typeof value.toDate === 'function') return value.toDate().getTime();
  const t = new Date(value).getTime();
  return Number.isFinite(t) ? t : 0;
}

function latestByDate(records) {
  if (!Array.isArray(records) || records.length === 0) return null;
  return records.reduce((best, item) => {
    const bestTime = toTime(best && (best.date || best.createdAt || best.timestamp || best.month));
    const itemTime = toTime(item && (item.date || item.createdAt || item.timestamp || item.month));
    return itemTime >= bestTime ? item : best;
  }, records[0]);
}

export function summarizeStudentRecords(input = {}) {
  const emotions = Array.isArray(input.emotions) ? input.emotions : [];
  const tests = input.tests || {};
  const progress = Array.isArray(input.learningProgress) ? input.learningProgress : [];
  const latestEmotion = latestByDate(emotions);
  const bestLearningLevel = progress.reduce((best, rec) => {
    const lvl = parseInt(rec && rec.level, 10);
    return Number.isFinite(lvl) && lvl > best ? lvl : best;
  }, 0);

  const testSummaries = STUDENT_RECORD_TESTS.map((meta) => {
    const records = Array.isArray(tests[meta.id]) ? tests[meta.id] : [];
    const latest = latestByDate(records);
    return {
      ...meta,
      count: records.length,
      latestDate: latest ? (latest.date || latest.createdAt || latest.timestamp || latest.month || '') : '',
    };
  });

  return {
    emotionCount: emotions.length,
    latestEmotion: latestEmotion ? {
      name: latestEmotion.emotion || '',
      intensity: latestEmotion.intensity || null,
      date: latestEmotion.date || latestEmotion.createdAt || '',
    } : null,
    learning: {
      completedLevels: progress.length,
      bestLevel: bestLearningLevel || null,
    },
    tests: testSummaries,
    totalTests: testSummaries.reduce((sum, item) => sum + item.count, 0),
  };
}
