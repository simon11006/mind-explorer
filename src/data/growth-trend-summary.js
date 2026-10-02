/*
 * 성장 추이 분석 '핵심 결론' 문장의 근거를 정리한다.
 *
 * 예전에는 방향(좋아짐·나빠짐)을 정한 지표(outcome)만 세었는데, 지금 주 분석인 4영역 구성비는
 * "증감 자체가 개선이나 악화를 뜻하지 않는다"고 보아 방향을 정하지 않는다. 그래서 비교할 수 있는
 * 자료가 충분해도 늘 "참여한 학생이 부족하여 결론을 내릴 수 없습니다"라고 나왔다 — 바로 위의
 * "자료 검증 결과: 집단 비교 가능"과 서로 어긋났다. 분석한 지표가 있으면 그 결과를 말한다.
 */
export function summarizeGroupChange(validResults) {
  const results = Array.isArray(validResults) ? validResults : [];
  if (!results.length) return { kind: 'insufficient' };

  const directional = results.filter((result) => result.outcome);
  if (directional.length) {
    const favorable = directional.filter((result) => result.significant && result.favorableChange === 'favorable');
    const unfavorable = directional.filter((result) => result.significant && result.favorableChange === 'unfavorable');
    if (!favorable.length && !unfavorable.length) return { kind: 'none', analyzed: results.length };
    return {
      kind: 'directional',
      favorable: favorable.length,
      unfavorable: unfavorable.length,
      stable: directional.filter((result) => !result.significant).length,
    };
  }

  const significant = results.filter((result) => result.significant);
  if (!significant.length) return { kind: 'none', analyzed: results.length };
  return { kind: 'neutral', analyzed: results.length, labels: significant.map((result) => result.label) };
}
