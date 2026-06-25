// teacher/t-students-detail.js(학생 상세 화면)의 감정 분석/분류 순수 함수들. 그대로 옮긴
// 것이다(진행 상태 console.log만 제거). `getEmotionCategory`(전역 함수, shared/legacy-utils.js)
// 직접 호출은 `classifyEmotion` 매개변수로 주입받는다. 학생 분류 규칙(`classifyStudentForGrowthPoints`)
// 과 분산 계산(`calculateVarianceForClassification`)은 teacher/t-analysis.js에서 추출한
// src/data/analysis-engine.js의 classifyStudent/calculateVariance와 완전히 동일한 로직이라
// 중복 정의하지 않고 그대로 재사용한다(호출부에서 import).

export function getMonthlyEmotions(emotions, now = new Date()) {
  const currentMonthString = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  return emotions.filter((emotion) => {
    const emotionDate = new Date(emotion.date);
    const emotionMonthString = `${emotionDate.getFullYear()}-${String(emotionDate.getMonth() + 1).padStart(2, '0')}`;
    return emotionMonthString === currentMonthString;
  });
}

export function getPreviousMonthEmotions(emotions, now = new Date()) {
  const previousMonth = now.getMonth() === 0 ? 12 : now.getMonth();
  const previousYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const previousMonthString = `${previousYear}-${String(previousMonth).padStart(2, '0')}`;

  return emotions.filter((emotion) => {
    const emotionDate = new Date(emotion.date);
    const emotionMonthString = `${emotionDate.getFullYear()}-${String(emotionDate.getMonth() + 1).padStart(2, '0')}`;
    return emotionMonthString === previousMonthString;
  });
}

// 최근 1개월 기준 기본 통계(총 기록 수/기록일 수/긍정비율/평균강도/상위 감정 3개).
export function analyzeStudentEmotions(emotions, classifyEmotion, now = new Date()) {
  const oneMonthAgo = new Date(now);
  oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);

  const recentEmotions = emotions.filter((emotion) => new Date(emotion.date) >= oneMonthAgo);

  if (recentEmotions.length === 0) {
    return {
      totalRecords: 0,
      recordDays: 0,
      positiveRatio: 0,
      averageIntensity: 0,
      topEmotions: [],
    };
  }

  const totalRecords = recentEmotions.length;
  const recordDays = new Set(recentEmotions.map((e) => e.date)).size;

  const emotionCounts = {};
  let positiveCount = 0;
  let totalIntensity = 0;

  recentEmotions.forEach((emotion) => {
    emotionCounts[emotion.emotion] = (emotionCounts[emotion.emotion] || 0) + 1;
    if (classifyEmotion(emotion.emotion) === 'positive') {
      positiveCount++;
    }
    totalIntensity += emotion.intensity || 3;
  });

  const positiveRatio = Math.round((positiveCount / totalRecords) * 100);
  const averageIntensity = Math.round((totalIntensity / totalRecords) * 10) / 10;

  const topEmotions = Object.entries(emotionCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, count]) => ({ name, count }));

  return { totalRecords, recordDays, positiveRatio, averageIntensity, topEmotions };
}

// 감정 분산(표준편차) — 긍정은 +강도, 부정은 -강도, 중립은 (강도-3)*0.5로 점수화.
export function calculateEmotionVariance(emotions, classifyEmotion) {
  if (!emotions || emotions.length === 0) {
    return 0;
  }

  const emotionScores = emotions.map((e) => {
    const intensity = parseInt(e.intensity) || 3;
    const cat = classifyEmotion(e.emotion);
    if (cat === 'positive') {
      return intensity;
    } else if (cat === 'negative') {
      return -intensity;
    } else {
      return (intensity - 3) * 0.5;
    }
  });

  if (emotionScores.length === 0) {
    return 0;
  }

  const mean = emotionScores.reduce((sum, score) => sum + score, 0) / emotionScores.length;

  if (emotionScores.length === 1) {
    return 0;
  }

  const variance = emotionScores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / emotionScores.length;
  const standardDeviation = Math.sqrt(variance);

  return isNaN(standardDeviation) ? 0 : standardDeviation;
}

// 이번 달 감정 안정성(1~5 stars + 등급 텍스트), 분산값 기준 5단계.
export function calculateEmotionStability(emotions, classifyEmotion, now = new Date()) {
  const monthlyEmotions = getMonthlyEmotions(emotions, now);

  if (monthlyEmotions.length === 0) {
    return { level: '분석 대기중', stars: 0 };
  }

  if (monthlyEmotions.length < 3) {
    return { level: '데이터 부족', stars: 1 };
  }

  const emotionVariance = calculateEmotionVariance(monthlyEmotions, classifyEmotion);

  if (isNaN(emotionVariance) || emotionVariance < 1.0) {
    return { level: '매우 안정적', stars: 5 };
  } else if (emotionVariance < 1.8) {
    return { level: '안정적', stars: 4 };
  } else if (emotionVariance < 2.8) {
    return { level: '보통', stars: 3 };
  } else if (emotionVariance < 3.8) {
    return { level: '다소 불안정', stars: 2 };
  } else {
    return { level: '불안정', stars: 1 };
  }
}

export function checkConsecutiveNegativeEmotions(emotions, classifyEmotion) {
  let maxConsecutive = 0;
  let currentConsecutive = 0;

  emotions.forEach((emotion) => {
    if (classifyEmotion(emotion.emotion) === 'negative') {
      currentConsecutive++;
      maxConsecutive = Math.max(maxConsecutive, currentConsecutive);
    } else {
      currentConsecutive = 0;
    }
  });

  return maxConsecutive;
}

// 30일 기준 감정 주의 신호 분석(위험신호 건수/연속부정/참여율) + 5단계 분류(교사용
// 대시보드와 동일한 기준: 위험신호 5건↑/연속부정 3일↑/부정비율 70%↑ → at-risk 등).
export function analyzeEmotionAlerts(emotions, classifyEmotion, now = new Date()) {
  const monthlyEmotions = getMonthlyEmotions(emotions, now);

  if (monthlyEmotions.length === 0) {
    return {
      count: 0,
      summary: '데이터 없음',
      classification: 'normal',
      riskCount: 0,
      positiveCount: 0,
      negativeCount: 0,
      participationRate: 0,
    };
  }

  const riskSignals = monthlyEmotions.filter((e) => classifyEmotion(e.emotion) === 'negative' && (e.intensity || 3) === 5);
  const riskCount = riskSignals.length;

  const consecutiveNegative = checkConsecutiveNegativeEmotions(
    [...monthlyEmotions].sort((a, b) => new Date(a.date) - new Date(b.date)),
    classifyEmotion,
  );

  const positiveCount = monthlyEmotions.filter((e) => classifyEmotion(e.emotion) === 'positive').length;
  const negativeCount = monthlyEmotions.filter((e) => classifyEmotion(e.emotion) === 'negative').length;

  const today = now;
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const firstRecordDate = monthlyEmotions.length > 0
    ? new Date(Math.min(...monthlyEmotions.map((e) => new Date(e.date)))) : today;

  const participationStartDate = firstRecordDate > thirtyDaysAgo ? firstRecordDate : thirtyDaysAgo;
  const participationDays = Math.ceil((today - participationStartDate) / (1000 * 60 * 60 * 24)) + 1;
  const recordDays = new Set(monthlyEmotions.map((e) => e.date)).size;
  const participationRate = participationDays > 0 ? Math.round((recordDays / Math.min(participationDays, 30)) * 100) : 0;

  let classification = 'normal';
  let summary = '';

  if (riskCount >= 5 || consecutiveNegative >= 3 || (negativeCount > positiveCount * 2 && monthlyEmotions.length >= 5)) {
    classification = 'at-risk';
    summary = `위험군 (위험신호 ${riskCount}건${consecutiveNegative >= 3 ? `, 연속부정 ${consecutiveNegative}일` : ''})`;
  } else if (participationRate < 50 || (negativeCount > positiveCount && monthlyEmotions.length >= 5)) {
    classification = 'attention';
    summary = participationRate < 50 ? `관심형 (참여율 ${participationRate}%)` : '관심형 (부정감정 우세)';
  } else if (positiveCount > negativeCount && riskCount <= 2) {
    classification = 'improving';
    summary = '개선형 (긍정적 변화)';
  } else if (positiveCount >= monthlyEmotions.length * 0.6 && riskCount <= 1) {
    classification = 'stable';
    summary = '안정적 상태';
  } else {
    classification = 'normal';
    summary = '일반적 상태';
  }

  return { count: riskCount, summary, classification, riskCount, positiveCount, negativeCount, participationRate };
}

// classifyStudent(src/data/analysis-engine.js)와 같은 프로파일 형태를 만들어 동일한 5단계
// 분류 규칙을 재사용할 수 있게 함. calculateVariance도 analysis-engine.js의 것을 그대로 주입.
export function createStudentProfileForClassification(allEmotions, recentEmotions, classifyEmotion, calculateVarianceFn, now = new Date()) {
  const today = now;
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const statistics = {
    totalRecords: allEmotions.length,
    recentPositiveCount: recentEmotions.filter((e) => classifyEmotion(e.emotion) === 'positive').length,
    recentNegativeCount: recentEmotions.filter((e) => classifyEmotion(e.emotion) === 'negative').length,
    recentNeutralCount: recentEmotions.filter((e) => classifyEmotion(e.emotion) === 'neutral').length,
    riskCount: recentEmotions.filter((e) => classifyEmotion(e.emotion) === 'negative' && (e.intensity || 3) === 5).length,
    participationRate: 0,
  };

  if (recentEmotions.length > 0) {
    const firstRecordDate = new Date(Math.min(...recentEmotions.map((e) => new Date(e.date))));
    const participationStartDate = firstRecordDate > thirtyDaysAgo ? firstRecordDate : thirtyDaysAgo;
    const participationDays = Math.ceil((today - participationStartDate) / (1000 * 60 * 60 * 24)) + 1;
    const recordDays = new Set(recentEmotions.map((e) => e.date)).size;
    statistics.participationRate = participationDays > 0
      ? Math.round((recordDays / Math.min(participationDays, 30)) * 100) : 0;
  }

  const trends = { recentTrend: 0, consistency: 0 };

  if (recentEmotions.length >= 6) {
    const halfPoint = Math.floor(recentEmotions.length / 2);
    const earlier = recentEmotions.slice(0, halfPoint);
    const later = recentEmotions.slice(halfPoint);

    const earlierNegative = earlier.filter((r) => classifyEmotion(r.emotion) === 'negative').length;
    const laterNegative = later.filter((r) => classifyEmotion(r.emotion) === 'negative').length;

    const earlierNegativeRate = earlier.length > 0 ? earlierNegative / earlier.length : 0;
    const laterNegativeRate = later.length > 0 ? laterNegative / later.length : 0;

    if (laterNegativeRate > earlierNegativeRate + 0.2) trends.recentTrend = -1;
    else if (laterNegativeRate < earlierNegativeRate - 0.2) trends.recentTrend = 1;
    else trends.recentTrend = 0;
  }

  if (recentEmotions.length >= 5) {
    const intensities = recentEmotions.map((r) => parseInt(r.intensity) || 3);
    const emotionScores = recentEmotions.map((r) => {
      const cat = classifyEmotion(r.emotion);
      if (cat === 'positive') return 1;
      if (cat === 'negative') return -1;
      return 0;
    });

    const intensityVariance = calculateVarianceFn(intensities);
    const emotionVariance = calculateVarianceFn(emotionScores);

    const combinedVariance = intensityVariance * 0.4 + emotionVariance * 0.6;
    trends.consistency = Math.max(0, Math.min(100, 100 - combinedVariance * 25));
  }

  return { statistics, trends, recentRecords: recentEmotions };
}

// 감정 분석 탭(t-analysis.js)과 동일한 5가지 분류 기준으로 "성장 포인트" 문구 생성.
// classifyStudentFn: src/data/analysis-engine.js의 classifyStudent를 주입.
export function analyzeGrowthPoints(emotions, classifyEmotion, classifyStudentFn, calculateVarianceFn, now = new Date()) {
  const monthlyEmotions = getMonthlyEmotions(emotions, now);

  if (monthlyEmotions.length === 0) {
    return { main: '데이터 없음', detail: '감정 기록이 없습니다' };
  }

  const studentProfile = createStudentProfileForClassification(emotions, monthlyEmotions, classifyEmotion, calculateVarianceFn, now);
  const classification = classifyStudentFn(studentProfile);

  const riskCount = monthlyEmotions.filter((e) => classifyEmotion(e.emotion) === 'negative' && (e.intensity || 3) === 5).length;

  switch (classification) {
    case 'at-risk':
      return { main: '🔴 위험형', detail: `위험신호 ${riskCount}건 - 즉시 상담 필요` };
    case 'attention':
      return {
        main: '🟡 관심형',
        detail: studentProfile.statistics.participationRate < 50
          ? `참여율 ${studentProfile.statistics.participationRate}% - 지속적 관찰 필요`
          : '부정 트렌드 - 지속적 관찰 필요',
      };
    case 'improving':
      return { main: '📈 개선형', detail: '긍정적 변화 - 격려와 지원 지속' };
    case 'stable':
      return { main: '🟢 안정형', detail: `일관성 ${Math.round(studentProfile.trends.consistency)}점 - 모범적 감정 관리` };
    case 'normal':
    default:
      return { main: '⚪ 일반형', detail: '평균적 감정 상태 - 현 상태 유지' };
  }
}

// 고민게시판 활동 점수 → 6단계 "소통 레벨" + 배지 (작성 10점/댓글 5점/도움됨 20점/반응 2점/해결 15점).
export function calculateCommunicationLevel(activity) {
  const score = (activity.myPostsCount * 10)
    + (activity.myCommentsCount * 5)
    + (activity.helpfulCommentsCount * 20)
    + (activity.receivedReactionsCount * 2)
    + (activity.solvedPostsCount * 15);

  let level = 1;
  let levelName = '새싹 소통러';
  let levelIcon = '🌱';
  let nextLevelScore = 50;

  if (score >= 300) {
    level = 6;
    levelName = '소통 마스터';
    levelIcon = '👑';
    nextLevelScore = null;
  } else if (score >= 200) {
    level = 5;
    levelName = '소통 전문가';
    levelIcon = '⭐';
    nextLevelScore = 300;
  } else if (score >= 120) {
    level = 4;
    levelName = '소통 고수';
    levelIcon = '🎯';
    nextLevelScore = 200;
  } else if (score >= 70) {
    level = 3;
    levelName = '소통 달인';
    levelIcon = '🚀';
    nextLevelScore = 120;
  } else if (score >= 30) {
    level = 2;
    levelName = '소통 도전자';
    levelIcon = '🔥';
    nextLevelScore = 70;
  }

  const badges = [];
  if (activity.myPostsCount >= 10) badges.push({ name: '고민 나눔이', icon: '📝', desc: '10개 이상의 고민 공유' });
  if (activity.helpfulCommentsCount >= 5) badges.push({ name: '도움 천사', icon: '😇', desc: '5개 이상의 도움되는 댓글' });
  if (activity.myCommentsCount >= 20) badges.push({ name: '소통왕', icon: '💬', desc: '20개 이상의 댓글 작성' });
  if (activity.solvedPostsCount >= 5) badges.push({ name: '문제 해결사', icon: '🎯', desc: '5개 이상의 고민 해결' });
  if (activity.receivedReactionsCount >= 50) badges.push({ name: '인기왕', icon: '❤️', desc: '50개 이상의 반응 받기' });

  return {
    level,
    levelName,
    levelIcon,
    score,
    nextLevelScore,
    progress: nextLevelScore ? Math.min(100, (score / nextLevelScore) * 100) : 100,
    badges,
  };
}
