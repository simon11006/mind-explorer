/*
 * Firestore 날짜값 정규화 (순수 함수, ESM).
 * 기존 teacher/t-growth-trend.js의 인라인/gtGetMonthFromDate 동작을 그대로 고정한다.
 * - 문자열은 재포맷하지 않고 그대로 다룬다(기존 코드가 문자열을 그대로 비교했기 때문).
 * - Firestore Timestamp(.toDate() 보유)는 로컬 시간 기준 YYYY-MM / YYYY-MM-DD 로 변환.
 */

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function firestoreToYM(value) {
  if (!value) return '';
  if (typeof value === 'string') return value.substring(0, 7);
  if (value.toDate) {
    const d = value.toDate();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }
  return '';
}

export function firestoreToYMD(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (value.toDate) {
    const d = value.toDate();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  return '';
}

// 현재 시각의 YYYY-MM(로컬 기준). "이달의 순위" 등 이번 달 판정에 쓴다.
export function currentYearMonth(now = new Date()) {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

// 학년도 학기 식별자. 1학기=3~8월, 2학기=9~2월.
// 1·2월은 직전 학년도의 2학기로 본다 → "YYYY-1" 또는 "YYYY-2"(YYYY=학년도 시작 연도).
// 같은 학기 동안 안정적인 키 → "이번 학기에 이미 제안함" 판정에 사용.
export function academicSemesterKey(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';
  const month = d.getMonth() + 1; // 1~12
  const year = d.getFullYear();
  if (month >= 3 && month <= 8) return `${year}-1`;
  if (month >= 9) return `${year}-2`;
  // 1~2월 → 직전 학년도 2학기
  return `${year - 1}-2`;
}
