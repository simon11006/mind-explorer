// 감정 차트(student-dashboard.js의 renderEmotionChart) Chart.js 데이터 변환의 순수 부분.
// 동작 보존: 입력이 같으면 기존 코드와 동일한 배열을 반환한다. Chart.js 인스턴스 생성/DOM은
// 호출부가 그대로 소유한다.

export function prepareEmotionChartData(emotions, { getCategory, getIcon }) {
  const recentEmotions = [...emotions].sort((a, b) => new Date(a.date) - new Date(b.date));

  const formattedDates = recentEmotions.map((e) => {
    const date = new Date(e.date);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  });

  const emotionScores = recentEmotions.map((e) => {
    const score = parseInt(e.intensity) || 3;
    const cat = getCategory(e.emotion);
    if (cat === 'positive') return score;
    if (cat === 'negative') return -score;
    return 0; // 중립 감정은 정확히 0
  });

  const emotionIcons = recentEmotions.map((e) => getIcon(e.emotion));

  return { recentEmotions, formattedDates, emotionScores, emotionIcons };
}
