// 순위 변동(전일 대비) 계산 — 순수 함수.
// rows: buildExplorerRanking 계열 결과(정렬됨, 각 항목이 .key/.rank를 가짐).
// previousRanks: 가장 최근에 저장된 스냅샷 { [studentKey]: rank, ... } — 없으면(스냅샷 자체가
// 없거나 조회 실패) 비교 불가로 보고 모든 행에 rankChange: null을 붙인다.
export function attachRankChanges(rows, previousRanks) {
  if (!previousRanks) {
    return rows.map((row) => ({ ...row, rankChange: null }));
  }
  return rows.map((row) => {
    const prevRank = previousRanks[row.key];
    if (prevRank == null) {
      return { ...row, rankChange: { type: 'new' } };
    }
    // 양수 = 지난 기록보다 등수가 낮은 숫자로 바뀜 = 상승. 등수 자체가 "낮을수록 좋음"이므로
    // delta = 지난 순위 - 오늘 순위.
    const delta = prevRank - row.rank;
    if (delta === 0) {
      return { ...row, rankChange: { type: 'same' } };
    }
    return { ...row, rankChange: { type: delta > 0 ? 'up' : 'down', delta: Math.abs(delta) } };
  });
}
