// teacher/t-teacher-management.js(시스템 관리 — 교사 목록)의 로그인 상태 표시 순수 함수들.
// 그대로 옮긴 것이다. 전역 `window.formatDate` 호출은 매개변수로 주입받는다.

function toDateValue(lastLogin) {
  return lastLogin.toDate ? lastLogin.toDate() : new Date(lastLogin);
}

// 'never' | 'today' | 'recent'(7일 이내) | 'month'(30일 이내) | 'old'.
export function getLoginStatus(lastLogin, now = new Date()) {
  if (!lastLogin) return 'never';

  const loginDate = toDateValue(lastLogin);
  const daysDiff = Math.floor((now - loginDate) / (1000 * 60 * 60 * 24));

  if (daysDiff === 0) return 'today';
  if (daysDiff <= 7) return 'recent';
  if (daysDiff <= 30) return 'month';
  return 'old';
}

// 분/시간/일/주/개월 단위 상대시간 텍스트. 365일 초과시 formatDate(주입)로 절대 날짜 표시.
export function formatLastLogin(lastLogin, formatDate, now = new Date()) {
  if (!lastLogin) return '로그인 기록 없음';

  const loginDate = toDateValue(lastLogin);
  const daysDiff = Math.floor((now - loginDate) / (1000 * 60 * 60 * 24));

  if (daysDiff === 0) {
    const hoursDiff = Math.floor((now - loginDate) / (1000 * 60 * 60));
    if (hoursDiff === 0) {
      const minutesDiff = Math.floor((now - loginDate) / (1000 * 60));
      return minutesDiff <= 1 ? '방금 전' : `${minutesDiff}분 전`;
    }
    return `${hoursDiff}시간 전`;
  } else if (daysDiff === 1) {
    return '어제';
  } else if (daysDiff <= 7) {
    return `${daysDiff}일 전`;
  } else if (daysDiff <= 30) {
    const weeksDiff = Math.floor(daysDiff / 7);
    return `${weeksDiff}주 전`;
  } else if (daysDiff <= 365) {
    const monthsDiff = Math.floor(daysDiff / 30);
    return `${monthsDiff}개월 전`;
  } else {
    return formatDate(lastLogin);
  }
}

export function getLoginTooltip(lastLogin, formatDate, now = new Date()) {
  if (!lastLogin) return '아직 한 번도 로그인하지 않은 계정입니다.';

  const loginDate = toDateValue(lastLogin);
  const formatted = formatDate(lastLogin);
  const daysDiff = Math.floor((now - loginDate) / (1000 * 60 * 60 * 24));

  if (daysDiff === 0) return `오늘 로그인: ${formatted}`;
  if (daysDiff <= 7) return `최근 활동: ${formatted}`;
  if (daysDiff <= 30) return `이번 달 로그인: ${formatted}`;
  return `마지막 로그인: ${formatted}`;
}
