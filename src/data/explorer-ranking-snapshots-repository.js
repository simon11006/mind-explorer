// 마음 탐험 순위의 "전일 대비" 배지(▲▼)를 위한 일별 스냅샷 저장소.
//
// class-explorer-ranking.js의 순위 계산 자체는 실시간 누적/월별 재계산이라 "그날그날의
// 등수"를 따로 기억하지 않는다. 전일 대비를 보여주려면 "어제의 등수"가 필요하므로,
// 순위를 계산할 때마다 오늘 날짜로 등수 스냅샷을 저장해 두고(어차피 계산은 다 끝난 뒤라
// 부가 비용이 적다), 다음에 조회할 때 "어제" 날짜의 스냅샷과 비교한다.
//
// relationship-classic.js의 saveCurrentRankings/getPreviousRankings(월별 비교)와 같은
// 패턴을 하루 단위로 쓴 것이다 — 이미 검증된 접근이라 그대로 따른다.
//
// 문서 1개 = (학교·학년·반 범위, scope, [월], 날짜) 조합 하나의 학생별 등수 맵.
// 이번에 처음 켜는 기능이라 스냅샷이 없는 날(어제 아무도 화면을 안 열었던 경우 등)은
// 비교 불가로 보고 배지를 안 보여준다 — 하루 이틀 지나면 자연스럽게 채워진다.

const COLLECTION = 'explorer_ranking_snapshots';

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

// 어제 날짜 스냅샷의 등수 맵을 돌려준다. 없으면(첫 사용일 등) null — 호출부는 이를
// "비교 불가"로 다뤄 배지를 붙이지 않는다.
export async function loadYesterdayRankingSnapshot(identity, scope, deps, { month, now = new Date() } = {}) {
  try {
    if (!deps?.db || !deps?.doc || !deps?.getDoc) return null;
    const date = yesterdayYmd(now);
    const docId = snapshotDocId(identity, scope, date, month);
    const snap = await deps.getDoc(deps.doc(deps.db, COLLECTION, docId));
    if (!snap.exists()) return null;
    return snap.data()?.ranks || null;
  } catch (error) {
    console.warn(`전일 순위 스냅샷 조회 실패(${scope}):`, error);
    return null;
  }
}
