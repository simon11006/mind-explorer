// 검사 기록 카드의 날짜 계산 순수 함수. student-dashboard.js의 SCT/HTP 검사 기록 렌더 블록에
// 동일하게 두 번 복사돼 있던 타임스탬프 정규화 + 표시용 날짜 선택 로직을 그대로 옮긴 것이다.
// 동작 보존: 입력이 같으면 기존 코드와 동일한 Date/문자열을 반환한다.

// Firestore Timestamp(.toDate()) / Date / 문자열 / 숫자 / 그 외 → Date. 변환 실패 시 현재 시각.
export function resolveTestTimestampDate(timestamp, now = () => new Date()) {
  try {
    if (timestamp && typeof timestamp.toDate === 'function') {
      return timestamp.toDate();
    }
    if (timestamp instanceof Date) {
      return timestamp;
    }
    if (typeof timestamp === 'string' || typeof timestamp === 'number') {
      return new Date(timestamp);
    }
    return now();
  } catch {
    return now();
  }
}

// 표시용 날짜 문자열 선택: test.date 필드가 유효하면 우선 사용, 없거나 무효하면
// 정규화된 timestamp(fallbackDate)를 사용. formatTestDate는 호출부의 다국어 포맷 함수를 그대로 주입.
export function resolveTestDisplayDate({ date, fallbackDate }, formatTestDate) {
  try {
    if (date) {
      const examDate = new Date(date);
      if (!isNaN(examDate.getTime())) {
        return formatTestDate(examDate);
      }
    }
    return formatTestDate(fallbackDate);
  } catch {
    return formatTestDate(fallbackDate);
  }
}
