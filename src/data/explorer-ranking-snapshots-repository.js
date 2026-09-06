// 마음 탐험 순위의 "등수 변동" 배지(▲▼)를 위한 일별 스냅샷 저장소.
//
// class-explorer-ranking.js의 순위 계산 자체는 실시간 누적/월별 재계산이라 "그날그날의
// 등수"를 따로 기억하지 않는다. 등수 변동을 보여주려면 과거 시점의 등수가 필요하므로,
// 순위를 계산할 때마다 오늘 날짜로 등수 스냅샷을 저장해 두고(어차피 계산은 다 끝난 뒤라
// 부가 비용이 적다), 다음에 조회할 때 "기록이 있는 가장 최근 날짜"의 스냅샷과 비교한다.
//
// 2026-09-06 수정 ①: 정확히 "어제(오늘-1일)" 날짜만 봤는데, 주말·방학처럼 며칠 화면을
// 안 열면 그 사이 기록이 하나도 없어 비교가 통째로 사라졌다. 문서를 매일 하루씩 정확히
// 찾는 대신 최근 며칠을 한꺼번에 조회해 그중 가장 최근 것을 쓴다.
//
// 2026-09-06 수정 ②(사용자 정정): "토·일요일처럼 기록이 없는 날"엔 오늘을 새로 계산해
// 어제와 비교하는 게 아니라, 금요일에 이미 보여줬던 화면(그날의 등수 변동 배지)을 그대로
// 다시 보여줘야 한다 — 토·일은 활동이 없어 오늘 계산해도 금요일과 완전히 같은 값이 나오고,
// 그걸 "금요일과 비교"하면 전부 "변동 없음"이 되어 정작 금요일 자체가 목요일 대비 어떻게
// 움직였는지가 화면에서 사라진다. 그래서 각 스냅샷 문서에 그날의 등수(ranks)뿐 아니라
// 그날 실제로 표시했던 배지(changes)도 함께 저장한다. 오늘 계산한 등수가 가장 최근
// 스냅샷의 등수와 완전히 같으면("오늘은 기록하는 날이 아님") 새로 비교하지 않고 그
// 스냅샷의 changes를 그대로 재사용한다.
//
// 문서 1개 = (학교·학년·반 범위, scope, [월], 날짜) 조합 하나의 { 등수, 그날의 배지 }.
// 문서 id에 날짜가 그대로 박혀 있어(school_grade_class_scope[_month]_YYYY-MM-DD)
// 쿼리·색인 없이 최근 N일 후보 id를 만들어 병렬로 getDoc하면 된다 — Firestore 복합
// 색인이 필요 없다.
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

// rows(오늘 계산된 순위, 각 행에 rankChange가 이미 붙어 있어야 한다 — attachRankChanges
// 결과를 그대로 넘기거나, "오늘은 기록하는 날이 아님"이라 이전 스냅샷의 changes를 그대로
// 옮겨 붙인 rows를 넘긴다)를 오늘 날짜 스냅샷으로 저장한다. 실패해도(권한/네트워크 등)
// 화면 표시 자체를 막을 이유가 없어 조용히 넘어간다 — 다음 조회 때 다시 시도된다.
export async function saveRankingSnapshot(identity, scope, rows, deps, { month, now = new Date() } = {}) {
  try {
    if (!deps?.db || !deps?.doc || !deps?.setDoc) return false;
    const date = todayYmd(now);
    const docId = snapshotDocId(identity, scope, date, month);
    const ranks = Object.fromEntries(rows.map((row) => [row.key, row.rank]));
    const changes = Object.fromEntries(rows.map((row) => [row.key, row.rankChange ?? null]));
    await deps.setDoc(deps.doc(deps.db, COLLECTION, docId), {
      school: identity.school,
      grade: String(identity.grade ?? ''),
      class: String(identity.class ?? ''),
      scope,
      month: month || null,
      date,
      ranks,
      changes,
      savedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.warn(`순위 스냅샷 저장 실패(${scope}):`, error);
    return false;
  }
}

// 오늘보다 전이면서 기록이 있는 가장 최근 날짜의 스냅샷을 { ranks, changes } 형태로
// 돌려준다(대개는 어제지만, 어제 기록이 없으면 그 앞으로 최대 LOOKBACK_DAYS일까지
// 거슬러 찾는다). ranks는 다음 비교의 기준값, changes는 "오늘이 기록하는 날이 아닐 때"
// 그대로 재사용할 그날의 배지다. 그 안에 아무 기록도 없으면(첫 사용일 등) null —
// 호출부는 이를 "비교 불가"로 다뤄 배지를 붙이지 않는다.
export async function loadLatestRankingSnapshot(identity, scope, deps, { month, now = new Date() } = {}) {
  try {
    if (!deps?.db || !deps?.doc || !deps?.getDoc) return null;
    const candidates = recentDates(now, LOOKBACK_DAYS);
    const snaps = await Promise.all(candidates.map((date) => {
      const docId = snapshotDocId(identity, scope, date, month);
      return deps.getDoc(deps.doc(deps.db, COLLECTION, docId)).catch(() => null);
    }));
    const latest = snaps.find((snap) => snap?.exists?.());
    if (!latest) return null;
    const data = latest.data() || {};
    return { ranks: data.ranks || null, changes: data.changes || {} };
  } catch (error) {
    console.warn(`최근 순위 스냅샷 조회 실패(${scope}):`, error);
    return null;
  }
}
