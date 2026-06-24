// 감정 달력(student-dashboard.js의 renderEmotionCalendarWithStickers)의 순수 날짜 계산.
// 동작 보존: 입력이 같으면 기존 코드와 동일한 값을 반환한다. HTML 생성/이벤트 바인딩은
// 호출부가 그대로 소유한다.

// 보고 있는 달의 기본 정보: 시작 요일(0=일요일), 그 달의 총 일수.
export function computeMonthGrid(viewDate) {
  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();
  const firstDay = new Date(currentYear, currentMonth, 1);
  const lastDay = new Date(currentYear, currentMonth + 1, 0);
  return {
    currentYear,
    currentMonth,
    startingDay: firstDay.getDay(),
    monthLength: lastDay.getDate(),
  };
}

// 해당 달(연/월)에 속하는 감정 기록만 "일(day) → emotion" 맵으로.
export function mapEmotionsByDate(emotions, currentYear, currentMonth) {
  const emotionByDate = {};
  emotions.forEach((emotion) => {
    const date = new Date(emotion.date);
    if (date.getMonth() === currentMonth && date.getFullYear() === currentYear) {
      emotionByDate[date.getDate()] = emotion;
    }
  });
  return emotionByDate;
}
