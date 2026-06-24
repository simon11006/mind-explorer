// AI 인사이트 생성이 실패했을 때 쓰는 기본(폴백) 인사이트의 순수 함수.
// student-dashboard.js의 getDefaultInsights()를 그대로 옮긴 것이다.

export function getDefaultInsights(emotions, getCategory) {
  const recentEmotions = emotions.slice(-7);

  let positiveCount = 0;
  let negativeCount = 0;
  recentEmotions.forEach((e) => {
    const cat = getCategory(e.emotion);
    if (cat === 'positive') positiveCount++;
    if (cat === 'negative') negativeCount++;
  });

  let mainInsight, trendInsight, recommendation;

  if (positiveCount > negativeCount) {
    mainInsight = '최근에는 긍정적인 감정을 많이 느끼고 있네요! 행복하고 편안한 마음이 이어지고 있어요. 😊';
    trendInsight = '긍정적인 감정이 계속되고 있어요. 이런 좋은 흐름을 계속 유지해 보세요!';
    recommendation = '지금의 행복한 순간들을 일기로 기록해두면 나중에 힘든 날에 큰 도움이 될 거예요.';
  } else if (negativeCount > positiveCount) {
    mainInsight = '최근에 조금 어려운 감정들을 경험하고 있군요. 모든 감정은 소중하고 자연스러운 것이에요. 💙';
    trendInsight = '부정적인 감정도 우리 삶의 일부예요. 이런 감정도 잘 표현하고 알아차리는 것이 중요해요.';
    recommendation = '심호흡하기, 좋아하는 음악 듣기, 친구와 대화하기 같은 활동이 기분 전환에 도움이 될 수 있어요.';
  } else {
    mainInsight = '다양한 감정들을 골고루 경험하고 있네요. 감정의 균형을 잘 유지하고 있어요! 🌈';
    trendInsight = '다양한 감정을 경험하는 것은 정서 발달에 매우 중요해요.';
    recommendation = '앞으로도 다양한 감정을 알아차리고 표현하는 연습을 계속해보세요.';
  }

  return `
        <div class="insight-main">
            <i class='bx bx-line-chart insight-icon'></i>
            <p>${mainInsight}</p>
        </div>
        <div class="insight-pattern">
            <i class='bx bx-trending-up insight-icon'></i>
            <p>${trendInsight}</p>
        </div>
        <div class="insight-recommendation">
            <i class='bx bx-bulb insight-icon'></i>
            <p><strong>AI 조언:</strong> ${recommendation}</p>
        </div>
    `;
}
