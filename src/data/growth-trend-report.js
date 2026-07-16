function formatStat(value) {
  return Number.isFinite(value) ? Number(value).toFixed(2) : '-';
}

export function formatAcademicP(value) {
  if (!Number.isFinite(value)) return 'p 산출 불가';
  if (value <= 0.001) return 'p < .001';
  return `p = ${value.toFixed(3).replace(/^0/, '')}`;
}

function describeDirection(result) {
  if (result.postMedian > result.preMedian) return '증가';
  if (result.postMedian < result.preMedian) return '감소';
  return '동일';
}

function buildResultParagraph(result) {
  if (result.insufficient) {
    return `${result.label}은 대응표본이 3명 미만(N = ${result.n})이어서 추론통계 분석에서 제외하였다.`;
  }

  if (result.testName === '정확 McNemar 검정') {
    const direction = result.diffMean > 0 ? '증가' : result.diffMean < 0 ? '감소' : '동일';
    const significance = result.significant ? '통계적으로 유의하였다' : '통계적으로 유의하지 않았다';
    return `${result.label}은 사전 ${formatStat(result.preMean)}%에서 사후 ${formatStat(result.postMean)}%로 ${direction}하였으나, `
      + `정확 McNemar 검정 결과 이 차이는 ${significance}(불일치쌍 = ${result.discordant}, `
      + `${formatAcademicP(result.rawP)}, Holm 보정 ${formatAcademicP(result.adjustedP)})`;
  }

  const direction = describeDirection(result);
  const significance = result.significant
    ? `통계적으로 유의하게 ${direction}하였다`
    : `차이는 통계적으로 유의하지 않았다`;
  const effect = `효과크기는 ${result.effectLabel} 수준이었다`;
  let practicalMeaning = '';
  if (result.significant && result.outcome && result.favorableChange === 'favorable') {
    practicalMeaning = ' 이는 정서 지표가 긍정적인 방향으로 변화했음을 의미한다.';
  } else if (result.significant && result.outcome && result.favorableChange === 'unfavorable') {
    practicalMeaning = ' 이는 정서 지표가 주의가 필요한 방향으로 변화했음을 의미한다.';
  }

  return `${result.label}의 중앙값은 사전 ${formatStat(result.preMedian)}(IQR = ${formatStat(result.preIQR)})에서 `
    + `사후 ${formatStat(result.postMedian)}(IQR = ${formatStat(result.postIQR)})로 나타났으며, ${significance}`
    + `(W = ${formatStat(result.W)}, ${formatAcademicP(result.rawP)}, Holm 보정 ${formatAcademicP(result.adjustedP)}, `
    + `r_rb = ${formatStat(result.rankBiserial)}, 변화량 중앙값의 95% CI [${formatStat(result.ciLow)}, ${formatStat(result.ciHigh)}]). `
    + `${effect}.${practicalMeaning}`;
}

function buildCompositionResultParagraph(result) {
  if (result.insufficient) {
    return `${result.label}은 부분중첩 표본 검정에 필요한 대응 관측 또는 한 시점 관측이 부족하여 산출하지 못했다.`;
  }
  const direction = result.diffMean > 0 ? '증가' : result.diffMean < 0 ? '감소' : '동일';
  const significance = result.significant ? '통계적으로 유의하였다' : '통계적으로 유의하지 않았다';
  return `${result.label}은 사전 전체 ${result.preN}명(M = ${formatStat(result.preMean)}, SD = ${formatStat(result.preSD)})에서 `
    + `사후 전체 ${result.postN}명(M = ${formatStat(result.postMean)}, SD = ${formatStat(result.postSD)})으로 ${direction}하였으며, `
    + `Welch형 부분중첩 표본 t 검정 결과 차이는 ${significance}(t(${formatStat(result.df)}) = ${formatStat(result.t)}, `
    + `${formatAcademicP(result.rawP)}, Holm 보정 ${formatAcademicP(result.adjustedP)}, Hedges' g = ${formatStat(result.hedgesG)}, `
    + `평균 차이의 95% CI [${formatStat(result.ciLow)}, ${formatStat(result.ciHigh)}]). `
    + `분석에는 대응 관측 ${result.pairedN}명, 사전만 관측 ${result.preOnlyN}명, 사후만 관측 ${result.postOnlyN}명이 포함되었다.`;
}

export function buildAcademicReport({
  analysisTarget,
  prePeriod,
  postPeriod,
  totalStudents,
  preParticipants,
  postParticipants,
  pairedN,
  excludedN,
  preOnlyN = 0,
  postOnlyN = 0,
  coverage,
  comparisons,
  compositionComparisons = [],
  relationship,
  qualitative,
  reliability,
}) {
  const target = analysisTarget || '분석 대상 집단';
  const method = `본 분석은 ${target} 학생의 사전 측정(${prePeriod})과 사후 측정(${postPeriod}) 간 변화를 검증하기 위해 동일 학생 대응표본 설계를 적용하였다. 각 측정 월에 감정 기록이 2건 이상 존재하는 학생만 정서 및 기록 건수 분석의 완전 대응표본에 포함하였다. 연속형·서열형 대응자료에는 양측 정확 Wilcoxon 부호순위 검정을, 참여 여부에는 양측 정확 McNemar 검정을 적용하였다. 변화량의 불확실성은 대응 변화량 중앙값의 95% 백분위 부트스트랩 신뢰구간으로 제시하였고, 효과크기는 순위양분상관(r_rb)으로 산출하였다. 복수 지표 검정에 따른 가족wise 오류율을 통제하기 위해 Holm 방식으로 p값을 보정하였으며, 최종 유의수준은 α = .05로 설정하였다.`;

  const coverageText = pairedN >= 3
    ? `최종 분석에 포함된 완전 대응표본의 비율은 ${formatStat(coverage)}%였다.`
    : '완전 대응표본이 3명 미만이므로 추론통계 결과를 해석하지 않았다.';
  const biasText = coverage < 80
    ? ' 완전 대응률이 80% 미만이므로 제외 사례의 특성과 결측 양상을 검토하고, 결측 편향 가능성을 연구의 제한점에 기술할 필요가 있다.'
    : '';
  const turnoverText = preOnlyN || postOnlyN
    ? ` 사전만 관측된 ${preOnlyN}명과 사후만 관측된 ${postOnlyN}명은 동일 학생 대응분석에서는 제외하되, 학급 구성 포함 보조 분석에는 포함하였다.`
    : '';
  const validation = `전체 등록 학생 ${totalStudents}명 중 사전 측정 참여자는 ${preParticipants}명, 사후 측정 참여자는 ${postParticipants}명이었으며, 두 시점의 포함 기준을 모두 충족한 학생은 ${pairedN}명이었다. 주 대응분석에서 한 시점 결측 또는 기록 부족으로 제외된 학생은 ${excludedN}명이었다.${turnoverText} ${coverageText}${biasText}`;

  const resultParagraphs = comparisons.map(buildResultParagraph);
  const compositionParagraphs = compositionComparisons.map(buildCompositionResultParagraph);
  const compositionText = compositionParagraphs.length
    ? `학급 구성 변동을 포함한 보조 분석에는 Welch형 부분중첩 표본 t 검정을 적용하였다. 이 분석은 대응 관측의 상관을 반영하면서 한 시점에만 관측된 학생의 자료도 사용한다. 다만 학급 구성 변화가 시점 효과와 함께 반영되므로, 개인 내 변화나 교육활동의 인과 효과가 아니라 각 시점 학급 전체의 평균 차이로 해석하였다.\n\n${compositionParagraphs.join('\n\n')}`
    : '';
  const relationshipText = relationship
    ? `교우관계 자료는 한 학급 관계망의 상호의존적 구조를 고려하여 추론통계량을 산출하지 않고 기술적으로 비교하였다. 사전·사후 관계망 참여자는 각각 ${relationship.preParticipants}명과 ${relationship.postParticipants}명이었다. ${relationship.rows.map((row) => `${row.label}은 ${formatStat(row.pre)}${row.unit}에서 ${formatStat(row.post)}${row.unit}로 ${row.delta > 0 ? '증가' : row.delta < 0 ? '감소' : '유지'}하였다`).join(', ')}.`
    : '';
  const qualitativeText = qualitative
    ? `SCT 자료는 사전 ${qualitative.sct.preCount}건, 사후 ${qualitative.sct.postCount}건이었고, HTP 자료는 사전 ${qualitative.htp.preCount}건, 사후 ${qualitative.htp.postCount}건이었다. 두 검사는 현재 표준화 수치 채점값이 저장되지 않으므로 p값과 효과크기를 산출하지 않았으며, 저장된 분류와 분석문은 질적 보조자료로만 해석하였다.`
    : '';
  const reliabilityText = reliability?.length
    ? `Big Five 영역별 내적 일관성은 사전과 사후에 각각 산출하였다. ${reliability.map((row) => `${row.label}: 사전 α = ${formatStat(row.preAlpha)}, 사후 α = ${formatStat(row.postAlpha)}`).join('; ')}. α가 산출되지 않은 영역은 완전 문항응답이 3명 미만이거나 총점 분산이 0인 경우이며, 해당 영역의 변화 결과는 탐색적으로 해석하였다.`
    : 'Big Five 문항 수준 자료가 충분하지 않아 척도 내적 일관성을 산출하지 못하였다.';
  const limitations = `본 분석은 비교집단이 없는 단일집단 사전·사후 설계이므로 관찰된 변화를 교육활동의 인과효과로 단정할 수 없다. 감정 기록은 자기선택적 반복 기록이어서 학생별 기록 빈도와 응답 성향의 영향을 받을 수 있다. Big Five 결과는 점수의 증가가 곧 개선을 뜻하지 않으며, 사용 척도의 연령 적합성·내적 일관성·종단 측정동일성이 별도로 검증되지 않은 경우 탐색적 결과로 제한하여 해석해야 한다. SCT와 HTP의 AI 생성 분석문은 표준화된 심리측정 점수가 아니므로 임상적 진단이나 정량적 효과 검정에 사용하지 않았다.`;
  const fullText = [
    `연구방법\n${method}`,
    `자료 검증\n${validation}`,
    `집단 사전·사후 결과\n${resultParagraphs.join('\n\n')}`,
    compositionText ? `학급 구성 포함 보조 분석\n${compositionText}` : '',
    relationshipText ? `교우관계 변화\n${relationshipText}` : '',
    qualitativeText ? `질적 검사자료\n${qualitativeText}` : '',
    `척도 신뢰도\n${reliabilityText}`,
    `연구의 제한점\n${limitations}`,
  ].filter(Boolean).join('\n\n');

  return { method, validation, resultParagraphs, compositionText, relationshipText, qualitativeText, reliabilityText, limitations, fullText };
}
