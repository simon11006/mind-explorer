// '오늘 마음 날씨' 탭의 날짜 키('YYYY-MM-DD', 한국 날짜) 계산.
//
// 2026-09-30: 날짜 이동이 `new Date(key + 'T00:00:00')`(로컬 자정)으로 만든 뒤
// `toISOString()`(UTC)으로 잘라서, 한국(UTC+9)에서는 항상 하루가 당겨졌다.
// 그 결과 '다음 날'은 제자리, '이전 날'은 이틀씩 건너뛰어 절반의 날짜에 도달할 수
// 없었다. 여기서는 날짜 키를 UTC 달력 날짜로만 다뤄 실행 환경의 시간대와 무관하게 만든다.

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function parseKey(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return { y, m, d };
}

// 지금 한국 날짜.
export function todayKeyKST(now = new Date()) {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

// 임의의 순간(Date/Firestore Timestamp)이 한국 날짜로 며칠인지.
export function toKSTDateKey(value) {
  const date = value?.toDate ? value.toDate() : value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return todayKeyKST(date);
}

// 날짜 키를 delta일 만큼 옮긴다. 달·해 경계와 윤년은 Date.UTC가 처리한다.
export function shiftDateKey(key, delta) {
  const { y, m, d } = parseKey(key);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

// '9월 28일 (월)'
export function formatDateKoreanWithDay(key) {
  const { y, m, d } = parseKey(key);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${m}월 ${d}일 (${WEEKDAYS[weekday]})`;
}

// 섹션 제목에 쓸 말: 오늘이면 '오늘', 아니면 '9월 28일'.
export function dayWordFor(key, todayKey = todayKeyKST()) {
  if (key === todayKey) return '오늘';
  const { m, d } = parseKey(key);
  return `${m}월 ${d}일`;
}
