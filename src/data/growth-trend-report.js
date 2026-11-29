import { formatMonth } from './growth-trend-stats.js';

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

  // 유의에 도달할 수 없는 표본 크기에서는 검정을 실시하지 않았다 — "유의하지 않았다"로
  // 쓰면 검정 결과가 있는 것처럼 읽히므로, 미실시 사실과 근거를 그대로 밝힌다.
  if (result.testTier === 'belowMinimum') {
    return `${result.label}은 유효 대응 ${result.effectiveN}쌍으로 양측 α = .05에 도달할 수 없어 `
      + '유의성 검정을 실시하지 않고 기술통계로만 제시하였다. '
      + `중앙값은 사전 ${formatStat(result.preMedian)}(IQR = ${formatStat(result.preIQR)})에서 `
      + `사후 ${formatStat(result.postMedian)}(IQR = ${formatStat(result.postIQR)})로 나타났으며, `
      + `변화량 중앙값은 ${formatStat(result.medianDiff)}였다. `
      + '해석은 영역별 인원·비율 변화를 주 근거로 하였다.';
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
    + `사후 ${formatStat(result.postMedian)}(IQR = ${formatStat(result.postIQR)})로 나타났으며, `
    + `${result.testName || 'Wilcoxon 부호순위 검정'} 결과 ${significance}`
    + `(W = ${formatStat(result.W)}, ${formatAcademicP(result.rawP)}, Holm 보정 ${formatAcademicP(result.adjustedP)}, `
    + `r_rb = ${formatStat(result.rankBiserial)}, 변화량 중앙값의 95% CI [${formatStat(result.ciLow)}, ${formatStat(result.ciHigh)}]). `
    + `${effect}.${practicalMeaning}`;
}

function buildCompositionResultParagraph(result) {
  if (result.insufficient) {
    return `${result.label}은 사전 또는 사후 집단의 유효 관측이 2명 미만이어서 추론통계를 산출하지 못했다.`;
  }
  if (result.nonInferential) {
    return `${result.label}은 사전 전체 ${result.preN}명(M = ${formatStat(result.preMean)}, SD = ${formatStat(result.preSD)})과 `
      + `사후 전체 ${result.postN}명(M = ${formatStat(result.postMean)}, SD = ${formatStat(result.postSD)})의 평균 차이가 ${formatStat(result.diffMean)}로 나타났다. `
      + '그러나 관측값의 분산이 0이어서 표준오차, p값, 신뢰구간 및 표준화 효과크기를 산출하지 않았으며 기술통계로만 제시하였다.';
  }
  const direction = result.diffMean > 0 ? '증가' : result.diffMean < 0 ? '감소' : '동일';
  const significance = result.significant ? '통계적으로 유의하였다' : '통계적으로 유의하지 않았다';
  return `${result.label}은 사전 전체 ${result.preN}명(M = ${formatStat(result.preMean)}, SD = ${formatStat(result.preSD)})에서 `
    + `사후 전체 ${result.postN}명(M = ${formatStat(result.postMean)}, SD = ${formatStat(result.postSD)})으로 ${direction}하였으며, `
    + `${result.testName} 결과 차이는 ${significance}(t(${formatStat(result.df)}) = ${formatStat(result.t)}, `
    + `${formatAcademicP(result.rawP)}, Holm 보정 ${formatAcademicP(result.adjustedP)}, Hedges' g = ${formatStat(result.hedgesG)}, `
    + `평균 차이의 95% CI [${formatStat(result.ciLow)}, ${formatStat(result.ciHigh)}]). `
    + `분석에는 대응 관측 ${result.pairedN}명, 사전만 관측 ${result.preOnlyN}명, 사후만 관측 ${result.postOnlyN}명이 포함되었다.`;
}

function formatCountShare(count, rate) {
  return Number.isFinite(rate) ? `${count}명(${formatStat(rate)}%)` : `${count}명`;
}

/** "해당 영역이 몇 명·몇 %에서 사후에 어떻게 바뀌었는지"만 보고 옮겨 쓸 수 있는 문단. */
function buildProportionRowSentence(row) {
  const direction = row.countDelta > 0 ? '증가' : row.countDelta < 0 ? '감소' : '유지';
  const deltaText = Number.isFinite(row.rateDelta)
    ? `${row.countDelta > 0 ? '+' : ''}${row.countDelta}명, ${formatStat(row.rateDelta)}%p`
    : `${row.countDelta > 0 ? '+' : ''}${row.countDelta}명`;
  return `${row.label}은 사전 ${formatCountShare(row.preCount, row.preRate)}에서 `
    + `사후 ${formatCountShare(row.postCount, row.postRate)}로 ${direction}하였다(${deltaText})`;
}

function buildProportionChangeText(proportionChange, pairedOnly) {
  if (!proportionChange) return '';
  const { readiness, dominantArea, comfortBand } = proportionChange;

  const methodSentence = `표본 크기에 따라 분석 방법을 달리 적용하였다. 본 분석의 대응 표본은 ${readiness.n}명으로 `
    + `적용 방법은 "${readiness.method}"이며, ${readiness.methodNote} ${readiness.detail}`;

  const dominantSentence = dominantArea?.rows?.length
    ? `학생별로 기록 비율이 가장 높은 영역을 주 영역으로 분류한 결과, 사전 ${dominantArea.preTotal}명과 `
      + `사후 ${dominantArea.postTotal}명의 분포는 다음과 같았다. `
      + `${dominantArea.rows.map(buildProportionRowSentence).join('. ')}.`
    : '';

  const bandSentence = comfortBand?.rows?.length
    ? `편안 영역 비율을 기준으로 구간을 나누어 살펴본 결과는 다음과 같았다. `
      + `${comfortBand.rows.map(buildProportionRowSentence).join('. ')}.`
    : '';

  const caveat = pairedOnly
    ? '위 인원과 비율은 두 시점에 모두 감정 기록이 있는 동일 학생만을 분모로 계산한 기술통계이다.'
    : '위 인원과 비율은 각 시점에 감정 기록이 있는 학생만을 분모로 계산한 기술통계이며, '
    + '집단 구성이 두 시점에서 달라질 수 있으므로 개인의 변화가 아니라 시점별 분포 차이로 해석해야 한다.';

  return [methodSentence, dominantSentence, bandSentence, caveat].filter(Boolean).join(' ');
}

/** 자료별 실제 측정 월. 기준 월과 다를 수 있으므로 보고서에 반드시 밝힌다. */
function buildMeasurementText(plan) {
  if (!plan.length) return '';
  const rows = plan.map((item) => `${item.label} ${formatMonth(item.preMonth)}→${formatMonth(item.postMonth)}`
    + `(두 시점 모두 참여 ${item.keys.size}명)`);
  return ' 실제 측정 월은 기준 기간 안에서 현재 명단의 전체 학생 중 80% 이상이 참여한 달을 우선하여, '
    + '사전은 기준 월 이후, 사후는 기준 월 이전의 가장 가까운 달로 정하였다. 80% 이상 참여한 달이 없는 시점은 '
    + '비교할 자료가 있는 가장 가까운 달을 사용하였다. 감정 기록은 한 달에 2건 이상 기록한 학생을 참여한 것으로 보았다. '
    + `자료별 실제 측정 월은 ${rows.join(', ')}이다.`;
}

export function buildAcademicReport({
  analysisTarget,
  prePeriod,
  postPeriod,
  totalStudents,
  preParticipants,
  postParticipants,
  pairedN,
  preOnlyN = 0,
  postOnlyN = 0,
  coverage,
  comparisons,
  pairedComparisons = [],
  relationship,
  qualitative,
  reliability,
  familyComparison,
  riskSignals,
  proportionChange,
  pairedOnly = false,
  measurementPlan = [],
}) {
  const target = analysisTarget || '분석 대상 집단';
  const measurementText = buildMeasurementText(measurementPlan);
  const method = pairedOnly
    ? `본 분석은 ${target}에서 사전과 사후 두 시점에 모두 자료가 있는 동일 학생만을 대상으로 하였다. 기준 월은 사전 ${prePeriod}, 사후 ${postPeriod}로 정하였다.${measurementText} 감정 기록은 편안&에너지↑, 편안&에너지↓, 불편&에너지↑, 불편&에너지↓의 4영역으로 분류하고 두 달 모두 2건 이상 기록한 학생의 영역 구성비를 산출하였다. 수치 자료의 변화는 표본 크기에 따라 정확 Wilcoxon 부호순위 검정 또는 정규근사를 적용하고, 유의성에 도달할 수 없는 크기에서는 검정을 실시하지 않고 기술통계로만 제시하였다. 변화량 중앙값의 95% 부트스트랩 신뢰구간과 순위이연 상관(r_rb)을 제시하였고, Holm 방식으로 p값을 보정하였다. 최종 유의수준은 α = .05로 설정하였다.`
    : `본 분석은 ${target}의 사전 측정(${prePeriod})과 사후 측정(${postPeriod}) 당시 학급에 속해 측정에 참여한 학생 전체를 각 시점의 집단으로 정의하였다. 감정 기록은 편안&에너지↑, 편안&에너지↓, 불편&에너지↑, 불편&에너지↓의 4영역으로 분류하고 학생별 영역 구성비를 산출하였다. 전입·전출로 두 집단의 구성이 달라질 수 있으므로 완전 대응 사례만 남기는 방식은 주 분석으로 사용하지 않았다. 두 시점에 일부 학생이 중복되면 반복 관측의 상관과 한 시점에만 존재하는 관측을 함께 반영하는 Welch형 부분중첩 표본 t 검정을, 중복 학생이 없으면 Welch 독립표본 t 검정을, 모든 학생이 동일하면 대응표본 t 검정을 자동 적용하였다. 평균 차이의 95% 신뢰구간과 Hedges' g를 제시하였고, 복수 지표의 가족wise 오류율을 통제하기 위해 Holm 방식으로 p값을 보정하였다. 최종 유의수준은 α = .05로 설정하였다.${measurementText}`;

  const coverageText = `두 시점에 모두 관측된 지속 재학생은 ${pairedN}명으로, 더 큰 시점 집단 대비 중첩률은 ${formatStat(coverage)}%였다.`;
  const turnoverText = preOnlyN || postOnlyN
    ? ` 사전만 관측된 ${preOnlyN}명과 사후만 관측된 ${postOnlyN}명도 주 집단 분석에 포함하였다.`
    : ' 두 시점의 관측 구성은 동일하였다.';
  const comparableText = measurementPlan.map((item) => `${item.label} ${item.keys.size}명`).join(', ');
  const validation = pairedOnly
    ? `자료별로 두 시점에 모두 참여한 동일 학생만 분석하였으며, 비교 학생 수는 ${comparableText}이었다. 한 시점에만 자료가 있는 학생과 비교할 학생이 없는 자료는 분석에서 제외하였다. 따라서 결과는 비교 학생의 개인 내 변화를 나타내며 학급 전체를 대표하지 않을 수 있다.`
    : `두 시점 중 한 번 이상 관측된 학생은 총 ${totalStudents}명이었다. 사전 집단은 ${preParticipants}명, 사후 집단은 ${postParticipants}명이었으며, ${coverageText}${turnoverText} 따라서 결과는 동일 개인의 평균 변화가 아니라 각 시점 학급 집단의 평균 차이를 나타낸다.`;

  const proportionChangeText = buildProportionChangeText(proportionChange, pairedOnly);
  const resultParagraphs = comparisons.map(pairedOnly ? buildResultParagraph : buildCompositionResultParagraph);
  // 동일 학생만 분석할 때는 위 결과가 곧 대응 분석이므로 참고 분석을 되풀이하지 않는다.
  const pairedParagraphs = (pairedOnly ? [] : pairedComparisons).filter((result) => !result.insufficient).map(buildResultParagraph);
  const pairedText = pairedParagraphs.length
    ? `두 시점에 모두 참여한 지속 재학생만을 대상으로 정확 대응검정을 추가 실시하였다. 이 분석은 개인 내 변화의 방향을 확인하는 참고 분석이며, 전입·전출 학생을 포함한 학급 전체의 변화는 주 집단 분석을 기준으로 해석하였다.\n\n${pairedParagraphs.join('\n\n')}`
    : '';
  const relationshipText = relationship
    ? `교우관계 자료는 한 학급 관계망의 상호의존적 구조를 고려하여 추론통계량을 산출하지 않고 기술적으로 비교하였다. 사전·사후 관계망 참여자는 각각 ${relationship.preParticipants}명과 ${relationship.postParticipants}명이었다. ${relationship.rows.map((row) => `${row.label}은 ${formatStat(row.pre)}${row.unit}에서 ${formatStat(row.post)}${row.unit}로 ${row.delta > 0 ? '증가' : row.delta < 0 ? '감소' : '유지'}하였다`).join(', ')}.`
    : '';
  const emotionFamilyText = familyComparison
    ? `사전에는 실제 감정 단어 ${familyComparison.pre.vocabularyCount}개가 ${familyComparison.pre.total}건 기록되었고, 사후에는 ${familyComparison.post.vocabularyCount}개가 ${familyComparison.post.total}건 기록되었다. 감정 가족별 구성비 변화는 ${familyComparison.rows.map((row) => `${row.label} ${formatStat(row.preRate)}%에서 ${formatStat(row.postRate)}%`).join(', ')}로 나타났다. 이 값은 기록 건수 기반 기술통계이며 학생별 반복 기록의 상관을 고려하여 p값을 산출하지 않았다.`
    : '';
  const riskSignalText = riskSignals
    ? `불편&에너지↑ 정서를 2회 이상 기록한 학생은 사전 ${riskSignals.pre.highEnergyRepeated}명, 사후 ${riskSignals.post.highEnergyRepeated}명이었고, 불편&에너지↓ 정서를 2회 이상 기록한 학생은 각각 ${riskSignals.pre.lowEnergyRepeated}명과 ${riskSignals.post.lowEnergyRepeated}명이었다. 강도 4~5의 불편 정서 기록 비율에 대한 학생별 평균은 사전 ${formatStat(riskSignals.pre.highIntensityRate)}%, 사후 ${formatStat(riskSignals.post.highIntensityRate)}%였다. 이는 진단 기준이 아니라 교실 관찰과 개별 확인을 위한 보조 신호로 해석하였다.`
    : '';
  const qualitativeCounts = [
    qualitative?.sct && `SCT 자료는 사전 ${qualitative.sct.preCount}건, 사후 ${qualitative.sct.postCount}건`,
    qualitative?.htp && `HTP 자료는 사전 ${qualitative.htp.preCount}건, 사후 ${qualitative.htp.postCount}건`,
  ].filter(Boolean);
  const qualitativeText = qualitativeCounts.length
    ? `${qualitativeCounts.join('이었고, ')}이었다. 이 자료는 현재 표준화 수치 채점값이 저장되지 않으므로 p값과 효과크기를 산출하지 않았으며, 저장된 분류와 분석문은 질적 보조자료로만 해석하였다.`
    : '';
  const reliabilityText = reliability?.length
    ? `Big Five 영역별 내적 일관성은 사전과 사후에 각각 산출하였다. ${reliability.map((row) => `${row.label}: 사전 α = ${formatStat(row.preAlpha)}, 사후 α = ${formatStat(row.postAlpha)}`).join('; ')}. α가 산출되지 않은 영역은 완전 문항응답이 3명 미만이거나 총점 분산이 0인 경우이며, 해당 영역의 변화 결과는 탐색적으로 해석하였다.`
    // null: 비교할 성격검사 자료가 없어 분석에서 제외한 경우 — 문단을 넣지 않는다.
    : reliability === null ? '' : 'Big Five 문항 수준 자료가 충분하지 않아 척도 내적 일관성을 산출하지 못하였다.';
  const designLimitation = pairedOnly
    ? '본 분석은 비교집단이 없는 단일집단 사전·사후 비교이므로 관찰된 변화를 교육활동의 인과효과로 단정할 수 없다. 두 시점에 모두 참여한 학생만 분석하여 전입·전출 학생이나 한 시점에만 참여한 학생의 변화는 반영되지 않았다. 자료마다 실제 측정 월과 간격이 다를 수 있으므로 서로 다른 자료의 변화량을 직접 비교하지 않아야 한다.'
    : '본 분석은 비교집단이 없는 반복 횡단 집단 비교이므로 관찰된 차이를 교육활동의 인과효과로 단정할 수 없다. 특히 전입·전출에 따른 학급 구성 변화와 시점의 효과가 함께 반영되므로, 집단 평균 차이는 개인의 평균 성장과 구분하여 해석해야 한다.';
  const limitations = `${designLimitation} 감정 기록은 자기선택적 반복 기록이어서 학생별 기록 빈도와 응답 성향의 영향을 받을 수 있다. 4영역과 감정 가족의 증감은 그 자체로 심리적 개선이나 악화를 뜻하지 않으며, 해당 시점에 실제 사용 가능했던 어휘와 교실 맥락을 함께 검토해야 한다. Big Five 결과는 점수의 증가가 곧 개선을 뜻하지 않으며, 사용 척도의 연령 적합성·내적 일관성·측정동일성이 별도로 검증되지 않은 경우 탐색적으로 해석해야 한다. SCT와 HTP의 AI 생성 분석문은 표준화된 심리측정 점수가 아니므로 임상적 진단이나 정량적 효과 검정에 사용하지 않았다.`;
  const fullText = [
    `연구방법\n${method}`,
    `자료 검증\n${validation}`,
    proportionChangeText ? `영역별 인원·비율 변화\n${proportionChangeText}` : '',
    resultParagraphs.length ? `${pairedOnly ? '동일 학생' : '집단'} 사전·사후 결과\n${resultParagraphs.join('\n\n')}` : '',
    pairedText ? `지속 재학생 참고 분석\n${pairedText}` : '',
    emotionFamilyText ? `감정 가족 변화\n${emotionFamilyText}` : '',
    riskSignalText ? `관찰 지원 지표\n${riskSignalText}` : '',
    relationshipText ? `교우관계 변화\n${relationshipText}` : '',
    qualitativeText ? `질적 검사자료\n${qualitativeText}` : '',
    reliabilityText ? `척도 신뢰도\n${reliabilityText}` : '',
    `연구의 제한점\n${limitations}`,
  ].filter(Boolean).join('\n\n');

  return { method, validation, proportionChangeText, resultParagraphs, pairedText, emotionFamilyText, riskSignalText, relationshipText, qualitativeText, reliabilityText, limitations, fullText };
}
