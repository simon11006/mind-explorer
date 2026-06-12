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
