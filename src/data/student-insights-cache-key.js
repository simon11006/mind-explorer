// 학생 AI 인사이트 localStorage 캐시 키 계산의 순수 부분. student-dashboard.js의
// generateStudentInsightsCacheKey/clearStudentInsightsCache/getStudentInsightsCacheStats
// 세 곳에 동일하게 반복되던 `${school}_${grade}_${class}_${number}` 조합과, 감정 데이터의
// 체크섬 해시를 그대로 옮긴 것이다. localStorage/sessionStorage 접근은 호출부가 그대로 소유한다.

export function buildStudentCacheUserKey({ school, grade, class: cls, number }) {
  return `${school}_${grade}_${cls}_${number}`;
}

// 간단한 32bit 체크섬 해시(암호화 목적 아님, 캐시 무효화 판단용).
export function simpleStudentHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // 32bit 정수로 변환
  }
  return Math.abs(hash).toString(36);
}

export function buildStudentInsightsCacheKey({ userKey, currentLanguage, emotions }) {
  const emotionData = emotions
    .map((e) => `${e.date}_${e.emotion}_${e.intensity}_${e.reason || ''}`)
    .join('|');
  const emotionHash = simpleStudentHash(emotionData);
  return `student_emotion_insights_${userKey}_${currentLanguage}_${emotionHash}`;
}
