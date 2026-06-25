// teacher/t-analysis.js(감정 분석 트렌드 탭)의 핵심 분석 엔진 — 장기 트렌드 분석, 종합
// 건강도 점수(5단계), 학생별 프로파일/위험 분류. 그대로 옮긴 것이다. `window.AnalysisModule.
// state`(students/minDate) 읽기와 `getEmotionCategory`(전역 함수, shared/legacy-utils.js)
// 직접 호출은 매개변수로 주입받는다. `now`도 매개변수로 주입 가능(기본값: 현재 시각 —
// 테스트에서 결정론적으로 고정할 수 있음).

export function getWeekKey(date) {
  const year = date.getFullYear();
  const firstDay = new Date(year, 0, 1);
  const weekNumber = Math.ceil(((date - firstDay) / 86400000 + firstDay.getDay() + 1) / 7);
  return `${year}-W${String(weekNumber).padStart(2, '0')}`;
}

export function calculateMonthPositivityRate(monthData) {
  const total = monthData.positive + monthData.negative + monthData.neutral;
  return total > 0 ? Math.round((monthData.positive / total) * 100) : 0;
}

export function calculateVariance(numbers) {
  const mean = numbers.reduce((sum, num) => sum + num, 0) / numbers.length;
  const squaredDiffs = numbers.map((num) => Math.pow(num - mean, 2));
  return squaredDiffs.reduce((sum, diff) => sum + diff, 0) / numbers.length;
}

export function countWeekdays(startDate, endDate) {
  let count = 0;
  const current = new Date(startDate);

  while (current <= endDate) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }

  return count;
}

// 1단계: 감정 안전성 점수(30점) — 30점 - (위험신호 개수 × 1점), 최소 0점.
export function calculateSafetyScore(analysis) {
  let riskSignalCount = 0;
  Object.values(analysis.riskTrend || {}).forEach((count) => {
    riskSignalCount += count;
  });
  return Math.max(0, 30 - riskSignalCount * 1);
}

// 2단계: 참여 활발성 점수(25점) — 참여율(%) × 0.25.
export function calculateParticipationScore(analysis, studentCount) {
  if (studentCount === 0) return 0;
  const participationRate = (analysis.uniqueStudents / studentCount) * 100;
  return Math.min(25, participationRate * 0.25);
}

// 3단계: 긍정도 점수(25점) — (긍정감정% + 중립감정%) × 0.25.
export function calculatePositivityScore(analysis, classifyEmotion) {
  if (analysis.totalRecords === 0) return 0;

  let positiveCount = 0;
  let neutralCount = 0;

  Object.entries(analysis.emotionDistribution || {}).forEach(([emotion, count]) => {
    const cat = classifyEmotion(emotion);
    if (cat === 'positive') {
      positiveCount += count;
    } else if (cat === 'neutral') {
      neutralCount += count;
    }
  });

  const positiveNeutralRate = ((positiveCount + neutralCount) / analysis.totalRecords) * 100;
  return Math.min(25, positiveNeutralRate * 0.25);
}

// 4단계: 감정 다양성 점수(10점) — 표현된 감정 종류 수 × 2, 최대 10점.
export function calculateDiversityScore(analysis) {
  const expressedEmotionTypes = Object.keys(analysis.emotionDistribution || {}).filter(
    (emotion) => analysis.emotionDistribution[emotion] > 0,
  ).length;
  return Math.min(10, expressedEmotionTypes * 2);
}

// 5단계: 꾸준함 점수(10점, 주말 제외) — 최근 1개월 평일 기준 연속 참여 일수 비율 × 10.
export function calculateConsistencyScoreWeekdays(analysis, now = new Date()) {
  const today = now;
  const oneMonthAgo = new Date(today);
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

  let weekdayCount = 0;

  const current = new Date(oneMonthAgo);
  const recordedDates = new Set();

  Object.entries(analysis.monthlyData || {}).forEach(([monthKey, data]) => {
    const [year, month] = monthKey.split('-');
    const monthDate = new Date(parseInt(year), parseInt(month) - 1, 1);

    if (monthDate >= oneMonthAgo) {
      if (data.total > 0) {
        const estimatedDays = Math.min(22, Math.ceil(data.total / 1.5));
        for (let i = 0; i < estimatedDays; i++) {
          recordedDates.add(`${monthKey}-${i}`);
        }
      }
    }
  });

  while (current <= today) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      weekdayCount++;
    }
    current.setDate(current.getDate() + 1);
  }

  const recordedWeekdays = Math.min(weekdayCount, recordedDates.size);

  if (weekdayCount === 0) return 0;

  const participationRatio = recordedWeekdays / weekdayCount;
  return Math.min(10, participationRatio * 10);
}

// 종합 건강도 점수(0-100, 5단계 합산). studentCount 0이거나 기록이 없으면 0.
export function calculateOverallHealth(analysis, studentCount, classifyEmotion, now = new Date()) {
  if (!studentCount || studentCount === 0) {
    return 0;
  }

  if (!analysis.totalRecords || analysis.totalRecords === 0) {
    return 0;
  }

  const safetyScore = calculateSafetyScore(analysis);
  const participationScore = calculateParticipationScore(analysis, studentCount);
  const positivityScore = calculatePositivityScore(analysis, classifyEmotion);
  const diversityScore = calculateDiversityScore(analysis);
  const consistencyScore = calculateConsistencyScoreWeekdays(analysis, now);

  const finalScore = safetyScore + participationScore + positivityScore + diversityScore + consistencyScore;

  return Math.max(0, Math.min(100, Math.round(finalScore)));
}

const ALL_EMOTIONS = ['행복해', '편안해', '기대돼', '뿌듯해', '지루해', '궁금해', '피곤해', '고민돼', '슬퍼', '화가 나', '걱정돼', '외로워'];
const WEEKDAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];

// emotionData: 전체 감정 기록 배열. options: { minDate, studentCount, classifyEmotion, now }.
export function analyzeLongTermTrends(emotionData, { minDate, studentCount, classifyEmotion, now = new Date() }) {
  const analysis = {
    totalRecords: emotionData.length,
    uniqueStudents: new Set(emotionData.map((e) => e.studentNumber)).size,
    dateRange: { start: minDate, end: now },
    monthlyData: {},
    weeklyData: {},
    weekdayPattern: {
      월: { positive: 0, negative: 0, neutral: 0 },
      화: { positive: 0, negative: 0, neutral: 0 },
      수: { positive: 0, negative: 0, neutral: 0 },
      목: { positive: 0, negative: 0, neutral: 0 },
      금: { positive: 0, negative: 0, neutral: 0 },
      토: { positive: 0, negative: 0, neutral: 0 },
      일: { positive: 0, negative: 0, neutral: 0 },
    },
    emotionDistribution: {},
    riskTrend: {},
    overallHealth: 0,
    positivityTrend: 0,
    currentPositivityRate: 0,
  };

  ALL_EMOTIONS.forEach((emotion) => {
    analysis.emotionDistribution[emotion] = 0;
  });

  const oneMonthAgo = new Date(now);
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

  emotionData.forEach((record) => {
    const date = new Date(record.date);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const weekKey = getWeekKey(date);
    const weekday = WEEKDAY_NAMES[date.getDay()];

    const isRecentMonth = date >= oneMonthAgo;

    if (!analysis.monthlyData[monthKey]) {
      analysis.monthlyData[monthKey] = {
        positive: 0, negative: 0, neutral: 0, total: 0,
        riskCount: 0, participants: new Set(),
      };
    }

    if (!analysis.weeklyData[weekKey]) {
      analysis.weeklyData[weekKey] = {
        positive: 0, negative: 0, neutral: 0, total: 0,
        riskCount: 0, participants: new Set(),
      };
    }

    if (!analysis.riskTrend[monthKey]) {
      analysis.riskTrend[monthKey] = 0;
    }

    const emotion = record.emotion;
    const intensity = parseInt(record.intensity) || 3;

    if (Object.prototype.hasOwnProperty.call(analysis.emotionDistribution, emotion)) {
      analysis.emotionDistribution[emotion]++;
    }

    const emotionCat = classifyEmotion(emotion);
    const isRisk = emotionCat === 'negative' && intensity === 5;

    if (emotionCat === 'positive') {
      analysis.monthlyData[monthKey].positive++;
      analysis.weeklyData[weekKey].positive++;
      if (isRecentMonth) analysis.weekdayPattern[weekday].positive++;
    } else if (emotionCat === 'negative') {
      analysis.monthlyData[monthKey].negative++;
      analysis.weeklyData[weekKey].negative++;
      if (isRecentMonth) analysis.weekdayPattern[weekday].negative++;

      if (isRisk) {
        analysis.monthlyData[monthKey].riskCount++;
        analysis.weeklyData[weekKey].riskCount++;
        analysis.riskTrend[monthKey]++;
      }
    } else {
      analysis.monthlyData[monthKey].neutral++;
      analysis.weeklyData[weekKey].neutral++;
      if (isRecentMonth) analysis.weekdayPattern[weekday].neutral++;
    }

    analysis.monthlyData[monthKey].total++;
    analysis.monthlyData[monthKey].participants.add(record.studentNumber);
    analysis.weeklyData[weekKey].total++;
    analysis.weeklyData[weekKey].participants.add(record.studentNumber);
  });

  const totalPositive = Object.values(analysis.emotionDistribution)
    .reduce((sum, count, index) => {
      const emotion = ALL_EMOTIONS[index];
      return classifyEmotion(emotion) === 'positive' ? sum + count : sum;
    }, 0);

  analysis.currentPositivityRate = analysis.totalRecords > 0
    ? Math.round((totalPositive / analysis.totalRecords) * 100) : 0;

  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const currentMonthKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

  const thisMonthParticipants = analysis.monthlyData[currentMonthKey]
    ? analysis.monthlyData[currentMonthKey].participants.size : 0;

  analysis.thisMonthParticipationRate = studentCount > 0
    ? Math.round((thisMonthParticipants / studentCount) * 100) : 0;

  const recentMonths = Object.keys(analysis.monthlyData).sort().slice(-3);
  if (recentMonths.length >= 2) {
    const earlyRate = calculateMonthPositivityRate(analysis.monthlyData[recentMonths[0]]);
    const recentRate = calculateMonthPositivityRate(analysis.monthlyData[recentMonths[recentMonths.length - 1]]);

    if (recentRate > earlyRate + 5) analysis.positivityTrend = 1;
    else if (recentRate < earlyRate - 5) analysis.positivityTrend = -1;
    else analysis.positivityTrend = 0;
  }

  analysis.overallHealth = calculateOverallHealth(analysis, studentCount, classifyEmotion, now);

  return analysis;
}

// 학생 분류('at-risk'/'attention'/'improving'/'stable'/'normal') — 최근 30일 기준.
export function classifyStudent(profile) {
  const stats = profile.statistics;
  const trends = profile.trends;
  const recentRecords = profile.recentRecords || [];

  if (stats.riskCount >= 5
    || (stats.recentNegativeCount > stats.recentPositiveCount && recentRecords.length >= 5)) {
    return 'at-risk';
  }

  if (stats.participationRate < 50 || trends.recentTrend === -1) {
    return 'attention';
  }

  if (trends.recentTrend === 1 && stats.recentPositiveCount > stats.recentNegativeCount) {
    return 'improving';
  }

  if (trends.consistency >= 80
    && stats.recentPositiveCount >= stats.recentNegativeCount * 1.5
    && stats.participationRate >= 80) {
    return 'stable';
  }

  return 'normal';
}

// emotionData: 전체 감정 기록 배열, students: window.AnalysisModule.state.students.
export function generateStudentProfiles(emotionData, students, classifyEmotion, now = new Date()) {
  const profiles = {};

  const today = now;
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  students.forEach((student) => {
    profiles[student.number] = {
      number: student.number,
      name: student.name,
      records: [],
      recentRecords: [],
      statistics: {
        totalRecords: 0,
        positiveCount: 0,
        negativeCount: 0,
        neutralCount: 0,
        recentPositiveCount: 0,
        recentNegativeCount: 0,
        recentNeutralCount: 0,
        averageIntensity: 0,
        dominantEmotion: null,
        riskCount: 0,
        participationRate: 0,
      },
      trends: {
        recentTrend: 0,
        consistency: 0,
        lastEmotionDate: null,
      },
      classification: 'normal',
      timeline: [],
    };
  });

  emotionData.forEach((record) => {
    const studentNumber = record.studentNumber;
    if (!profiles[studentNumber]) return;

    const profile = profiles[studentNumber];
    const emotion = record.emotion;
    const intensity = parseInt(record.intensity) || 3;
    const date = new Date(record.date);
    const isRecentMonth = date >= thirtyDaysAgo;

    profile.records.push(record);
    profile.statistics.totalRecords++;

    if (isRecentMonth) {
      profile.recentRecords.push(record);
    }

    const emotionCat = classifyEmotion(emotion);
    if (emotionCat === 'positive') {
      profile.statistics.positiveCount++;
      if (isRecentMonth) profile.statistics.recentPositiveCount++;
    } else if (emotionCat === 'negative') {
      profile.statistics.negativeCount++;
      if (isRecentMonth) profile.statistics.recentNegativeCount++;

      if (isRecentMonth && intensity === 5) {
        profile.statistics.riskCount++;
      }
    } else {
      profile.statistics.neutralCount++;
      if (isRecentMonth) profile.statistics.recentNeutralCount++;
    }

    profile.timeline.push({
      date: record.date,
      emotion,
      intensity,
      reason: record.reason || '',
      isRisk: emotionCat === 'negative' && intensity === 5 && isRecentMonth,
    });

    if (!profile.trends.lastEmotionDate || date > new Date(profile.trends.lastEmotionDate)) {
      profile.trends.lastEmotionDate = record.date;
    }
  });

  Object.values(profiles).forEach((profile) => {
    if (profile.statistics.totalRecords > 0) {
      const totalIntensity = profile.records.reduce((sum, r) => sum + (parseInt(r.intensity) || 3), 0);
      profile.statistics.averageIntensity = (totalIntensity / profile.statistics.totalRecords).toFixed(1);

      const emotionCounts = {};
      (profile.recentRecords || []).forEach((r) => {
        emotionCounts[r.emotion] = (emotionCounts[r.emotion] || 0) + 1;
      });

      let maxCount = 0;
      Object.entries(emotionCounts).forEach(([emotion, count]) => {
        if (count > maxCount) {
          maxCount = count;
          profile.statistics.dominantEmotion = emotion;
        }
      });

      if (!profile.statistics.dominantEmotion) {
        const allEmotionCounts = {};
        profile.records.forEach((r) => {
          allEmotionCounts[r.emotion] = (allEmotionCounts[r.emotion] || 0) + 1;
        });
        let allMaxCount = 0;
        Object.entries(allEmotionCounts).forEach(([emotion, count]) => {
          if (count > allMaxCount) {
            allMaxCount = count;
            profile.statistics.dominantEmotion = emotion;
          }
        });
      }

      let participationStartDate = thirtyDaysAgo;

      if (profile.records.length > 0) {
        const sortedRecords = [...profile.records].sort((a, b) => new Date(a.date) - new Date(b.date));
        const firstRecordDate = new Date(sortedRecords[0].date);

        if (firstRecordDate > thirtyDaysAgo) {
          participationStartDate = firstRecordDate;
        }
      }

      const weekdaysInPeriod = countWeekdays(participationStartDate, today);

      const periodRecords = profile.records.filter((r) => {
        const recordDate = new Date(r.date);
        return recordDate >= participationStartDate && recordDate <= today;
      });

      profile.statistics.participationRate = weekdaysInPeriod > 0
        ? Math.min(100, Math.round((periodRecords.length / weekdaysInPeriod) * 100)) : 0;

      const recentRecords = profile.recentRecords || [];
      if (recentRecords.length >= 6) {
        const halfPoint = Math.floor(recentRecords.length / 2);
        const earlier = recentRecords.slice(0, halfPoint);
        const later = recentRecords.slice(halfPoint);

        const earlierNegative = earlier.filter((r) => classifyEmotion(r.emotion) === 'negative').length;
        const laterNegative = later.filter((r) => classifyEmotion(r.emotion) === 'negative').length;

        const earlierNegativeRate = earlier.length > 0 ? earlierNegative / earlier.length : 0;
        const laterNegativeRate = later.length > 0 ? laterNegative / later.length : 0;

        if (laterNegativeRate > earlierNegativeRate + 0.2) profile.trends.recentTrend = -1;
        else if (laterNegativeRate < earlierNegativeRate - 0.2) profile.trends.recentTrend = 1;
        else profile.trends.recentTrend = 0;
      }

      if (recentRecords.length >= 5) {
        const intensities = recentRecords.map((r) => parseInt(r.intensity) || 3);
        const emotionScores = recentRecords.map((r) => {
          const cat = classifyEmotion(r.emotion);
          if (cat === 'positive') return 1;
          if (cat === 'negative') return -1;
          return 0;
        });

        const intensityVariance = calculateVariance(intensities);
        const emotionVariance = calculateVariance(emotionScores);

        const combinedVariance = intensityVariance * 0.4 + emotionVariance * 0.6;
        profile.trends.consistency = Math.max(0, Math.min(100, 100 - combinedVariance * 25));
      }

      profile.classification = classifyStudent(profile);
    }

    profile.timeline.sort((a, b) => new Date(b.date) - new Date(a.date));
  });

  return profiles;
}
