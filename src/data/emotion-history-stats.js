// 감정 기록 탭(student-dashboard.js)의 순수 계산 로직. 캘린더/통계/연속기록 배지 판정에 쓰이던
// 날짜 계산을 그대로 옮긴 것이다. 동작 보존: 입력이 같으면 기존 코드와 동일한 값을 반환한다.
// Firestore 쓰기(배지 부여)는 호출부(student-dashboard.js)가 그대로 소유하고, 여기는 순수 계산만 한다.

export function formatDateForQuery(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWeekdaysCount(year, month) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  let weekdayCount = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const dayOfWeek = new Date(year, month, day).getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      weekdayCount++;
    }
  }
  return weekdayCount;
}

export function getIntensityLabel(intensity, t) {
  const intensityKeys = ['veryWeak', 'weak', 'normal', 'strong', 'veryStrong'];
  const key = intensityKeys[intensity - 1] || 'normal';

  if (t) {
    const translated = t(`profile.emotionHistory.diary.intensityLabels.${key}`);
    if (translated && translated !== `profile.emotionHistory.diary.intensityLabels.${key}`) {
      return translated;
    }
  }

  const fallbackLabels = ['매우 약함', '약함', '보통', '강함', '매우 강함'];
  return fallbackLabels[intensity - 1] || '보통';
}

// 평일 기준 연속 기록일 수(주말 건너뛰기, 최근 평일 기록이 너무 오래되면 0).
export function computeConsecutiveWeekdayStreak(emotions, now = () => new Date()) {
  if (emotions.length === 0) return 0;

  const sortedEmotions = [...emotions].sort((a, b) => new Date(b.date) - new Date(a.date));

  const today = now();
  today.setHours(0, 0, 0, 0);

  let latestEmotionDate = null;
  let latestDay = -1;
  for (const emotion of sortedEmotions) {
    const emotionDate = new Date(emotion.date);
    emotionDate.setHours(0, 0, 0, 0);
    const emotionDay = emotionDate.getDay();
    if (emotionDay !== 0 && emotionDay !== 6) {
      latestEmotionDate = emotionDate;
      latestDay = emotionDay;
      break;
    }
  }
  if (!latestEmotionDate) return 0;

  const timeDiff = today - latestEmotionDate;
  const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));

  const todayDay = today.getDay();
  let maxAllowedDiff = 1;
  if (todayDay === 1 && latestDay === 5) {
    maxAllowedDiff = 3;
  } else if (todayDay === 0 || todayDay === 6) {
    maxAllowedDiff = todayDay === 0 ? 2 : 1;
  }
  if (daysDiff > maxAllowedDiff) return 0;

  let consecutiveDays = 1;
  const checkDate = new Date(latestEmotionDate);
  while (consecutiveDays < sortedEmotions.length) {
    do {
      checkDate.setDate(checkDate.getDate() - 1);
    } while (checkDate.getDay() === 0 || checkDate.getDay() === 6);

    const checkDateStr = formatDateForQuery(checkDate);
    const hasEmotion = sortedEmotions.some((emotion) => emotion.date === checkDateStr);
    if (hasEmotion) {
      consecutiveDays++;
    } else {
      break;
    }
  }

  return consecutiveDays;
}

// 이번 달의 모든 평일에 감정 기록이 있는지(한 달 완성 배지 판정용). 이번 달 기록이 0개면 false.
export function hasCompletedAllWeekdaysThisMonth(emotions, now = () => new Date()) {
  const today = now();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const monthEmotions = emotions.filter((e) => {
    const date = new Date(e.date);
    return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
  });
  if (monthEmotions.length === 0) return false;

  const weekdayCount = getWeekdaysCount(currentYear, currentMonth);
  const recordedWeekdays = new Set();
  monthEmotions.forEach((e) => {
    const date = new Date(e.date);
    const day = date.getDay();
    if (day !== 0 && day !== 6) {
      recordedWeekdays.add(date.getDate());
    }
  });

  return recordedWeekdays.size === weekdayCount;
}
