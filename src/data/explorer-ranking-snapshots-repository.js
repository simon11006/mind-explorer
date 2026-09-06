// 마음 탐험 순위의 "전일 대비" 배지(▲▼)를 위한 일별 스냅샷 저장소.
//
// class-explorer-ranking.js의 순위 계산 자체는 실시간 누적/월별 재계산이라 "그날그날의
// 등수"를 따로 기억하지 않는다. 등수 변동을 보여주려면 과거 시점의 등수가 필요하므로,
// 순위를 계산할 때마다 오늘 날짜로 등수 스냅샷을 저장해 두고(어차피 계산은 다 끝난 뒤라
// 부가 비용이 적다), 다음에 조회할 때 "기록이 있는 가장 최근 날짜"의 스냅샷과 비교한다.
//
// 2026-09-06 수정: 처음엔 정확히 "어제(오늘-1일)" 날짜만 봤는데, 주말·방학처럼 며칠
// 화면을 안 열면 그 사이 기록이 하나도 없어 비교가 통째로 사라졌다. "어제"라는 표현은
// 유지하되(오늘부터 거슬러 기록이 있는 가장 최근 날 = 대개는 정말 어제이므로), 문서를
// 매일 하루씩 정확히 찾는 대신 최근 며칠을 한꺼번에 조회해 그중 가장 최근 것을 쓴다.
//
// 문서 1개 = (학교·학년·반 범위, scope, [월], 날짜) 조합 하나의 학생별 등수 맵. 문서 id에
// 날짜가 그대로 박혀 있어(school_grade_class_scope[_month]_YYYY-MM-DD) 쿼리·색인 없이
// 최근 N일 후보 id를 만들어 병렬로 getDoc하면 된다 — Firestore 복합 색인이 필요 없다.
//
// 스냅샷이 하나도 없으면(이 기능을 쓴 첫날, 또는 LOOKBACK_DAYS보다 오래 화면을 안 연
// 경우) 비교 불가로 보고 배지를 안 보여준다.

const COLLECTION = 'explorer_ranking_snapshots';
const LOOKBACK_DAYS = 14; // 주말·방학을 넘길 정도의 여유. 그 이상 비면 비교를 포기한다.

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toYmd(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayYmd(now = new Date()) {
  return toYmd(now);
}

export function yesterdayYmd(now = new Date()) {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return toYmd(d);
}

// 오늘을 기준으로 어제부터 거슬러 count일치 날짜 문자열을 최신순으로 돌려준다.
function recentDates(now, count) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (i + 1)); // i=0 → 어제, i=1 → 그제, ...
    return toYmd(d);
  });
}

function sanitize(value) {
  return String(value ?? '').replace(/[^a-zA-Z0-9가-힣]/g, '');
}

// scope별로 스냅샷이 가리키는 범위가 다르다 — school 범위는 학년·반 구분이 없고,
// grade 범위는 반 구분이 없다. 같은 학교 안에서 스냅샷이 서로 덮어써지지 않게 한다.
function snapshotDocId(identity, scope, date, month) {
  const school = sanitize(identity.school);
  const grade = scope === 'school' ? 'all' : sanitize(identity.grade);
  const cls = (scope === 'school' || scope === 'grade') ? 'all' : sanitize(identity.class);
  const parts = [school, grade, cls, scope];
  if (scope === 'monthly' && month) parts.push(month);
  parts.push(date);
  return parts.join('_');
}

// rows(오늘 계산된 순위)를 오늘 날짜 스냅샷으로 저장한다. 실패해도(권한/네트워크 등)
// 화면 표시 자체를 막을 이유가 없어 조용히 넘어간다 — 다음 조회 때 다시 시도된다.
export async function saveRankingSnapshot(identity, scope, rows, deps, { month, now = new Date() } = {}) {
  try {
    if (!deps?.db || !deps?.doc || !deps?.setDoc) return false;
    const date = todayYmd(now);
    const docId = snapshotDocId(identity, scope, date, month);
    const ranks = Object.fromEntries(rows.map((row) => [row.key, row.rank]));
    await deps.setDoc(deps.doc(deps.db, COLLECTION, docId), {
      school: identity.school,
      grade: String(identity.grade ?? ''),
      class: String(identity.class ?? ''),
      scope,
      month: month || null,
      date,
      ranks,
      savedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.warn(`순위 스냅샷 저장 실패(${scope}):`, error);
    return false;
  }
}

// 오늘보다 전이면서 기록이 있는 가장 최근 날짜의 등수 맵을 돌려준다(대개는 어제지만,
// 어제 기록이 없으면 그 앞으로 최대 LOOKBACK_DAYS일까지 거슬러 찾는다). 그 안에
// 아무 기록도 없으면(첫 사용일 등) null — 호출부는 이를 "비교 불가"로 다뤄 배지를
// 붙이지 않는다.
export async function loadLatestRankingSnapshot(identity, scope, deps, { month, now = new Date() } = {}) {
  try {
    if (!deps?.db || !deps?.doc || !deps?.getDoc) return null;
    const candidates = recentDates(now, LOOKBACK_DAYS);
    const snaps = await Promise.all(candidates.map((date) => {
      const docId = snapshotDocId(identity, scope, date, month);
      return deps.getDoc(deps.doc(deps.db, COLLECTION, docId)).catch(() => null);
    }));
    const latest = snaps.find((snap) => snap?.exists?.());
    return latest ? (latest.data()?.ranks || null) : null;
  } catch (error) {
    console.warn(`최근 순위 스냅샷 조회 실패(${scope}):`, error);
    return null;
  }
}
