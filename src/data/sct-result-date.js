// SCT 결과화면에 표시할 검사일 문구("YYYY년 M월 D일") 계산. sct-module.js의
// prepareStudentResults() 안에 있던 날짜 파싱 로직을 그대로 옮긴 것이다. ISO 형식과
// YYYY-MM-DD 형식을 모두 허용하고, 유효하지 않으면 now(기본값: 현재 시각)로 대체한다.

export function resolveSctExamDateString(testDate, now = new Date()) {
  if (!testDate) {
    return formatKoreanDate(now);
  }

  let examDate;
  if (testDate.includes('T') || testDate.includes('Z')) {
    examDate = new Date(testDate);
  } else if (testDate.includes('-') && testDate.length === 10) {
    examDate = new Date(testDate + 'T00:00:00');
  } else {
    examDate = new Date(testDate);
  }

  if (isNaN(examDate.getTime())) {
    return formatKoreanDate(now);
  }

  return formatKoreanDate(examDate);
}

function formatKoreanDate(date) {
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
}
