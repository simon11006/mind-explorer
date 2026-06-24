// 감정 기록 통계 화면(student-dashboard.js의 renderEmotionStats)의 순수 집계 로직.
// 동작 보존: 입력이 같으면 기존 코드와 동일한 카운트/정렬 결과를 반환한다. HTML 생성과 i18n은
// 호출부가 그대로 소유한다.

export function computeEmotionStatsSummary(emotions, getCategory) {
  const emotionCounts = {};
  const categoryCounts = { positive: 0, negative: 0, neutral: 0 };
  const totalEmotions = emotions.length;

  if (totalEmotions === 0) {
    return { totalEmotions, emotionCounts, categoryCounts, mostFrequentEmotion: '', maxCount: 0, sortedEmotions: [] };
  }

  emotions.forEach((emotion) => {
    const emotionName = emotion.emotion;
    emotionCounts[emotionName] = (emotionCounts[emotionName] || 0) + 1;
    categoryCounts[getCategory(emotionName)]++;
  });

  let mostFrequentEmotion = '';
  let maxCount = 0;
  Object.entries(emotionCounts).forEach(([emotion, count]) => {
    if (count > maxCount) {
      mostFrequentEmotion = emotion;
      maxCount = count;
    }
  });

  const sortedEmotions = Object.entries(emotionCounts)
    .sort((a, b) => b[1] - a[1])
    .filter(([, count]) => count > 0);

  return { totalEmotions, emotionCounts, categoryCounts, mostFrequentEmotion, maxCount, sortedEmotions };
}
