// 성격돋보기(Big 5) 채점/분석/설명문의 순수 함수들. personality-module.js가 갖고 있던 로직을
// 그대로 옮긴 것이다. 전역 PersonalityModule 상태 읽기는 호출부가 그대로 소유하고, 여기는
// questions/answers/scores를 매개변수로 받는 순수 계산만 한다.

export function cleanMarkdownSymbols(text) {
  if (!text) return text;

  return text
    .replace(/^#{1,6}\s*/gm, '') // # 제거
    .replace(/\*\*(.*?)\*\*/g, '$1') // **bold** 제거
    .replace(/\*(.*?)\*/g, '$1') // *italic* 제거
    .replace(/^[-\*\+]\s*/gm, '') // 리스트 기호 제거
    .replace(/^\d+\.\s*/gm, '') // 숫자 리스트 제거
    .replace(/`(.*?)`/g, '$1') // 코드 백틱 제거
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1') // 링크 제거
    .trim();
}

export function getTopTraits(scores, count) {
  return Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([trait]) => trait);
}

// 문항 답변 → Big 5 5개 영역 평균 점수(1~5). 응답 없는 영역은 기본값 3.
export function computeBig5Scores(questions, answers) {
  const dimensions = {
    extraversion: [],
    agreeableness: [],
    conscientiousness: [],
    neuroticism: [],
    openness: [],
  };

  questions.forEach((question, index) => {
    const answer = answers[index];
    if (answer !== undefined && question.dimension) {
      const score = question.reverse ? 6 - answer : answer;
      dimensions[question.dimension].push(score);
    }
  });

  const scores = {};
  Object.keys(dimensions).forEach((dimension) => {
    if (dimensions[dimension].length > 0) {
      const sum = dimensions[dimension].reduce((a, b) => a + b, 0);
      scores[dimension] = sum / dimensions[dimension].length;
    } else {
      scores[dimension] = 3;
    }
  });

  return scores;
}

const DIMENSION_NAMES = {
  extraversion: '활발한 성격',
  agreeableness: '다정한 성격',
  conscientiousness: '계획적인 성격',
  neuroticism: '정서적 반응',
  openness: '새로운 것을 좋아하는 성격',
};

// BFI-2 하위요인(facet) 한국어 이름 — v2 문항은행의 facet 키와 1:1.
export const FACET_NAMES = {
  sociability: '사교성',
  assertiveness: '자기주장',
  energy: '활력',
  compassion: '연민(공감)',
  respectfulness: '공손·화합',
  trust: '신뢰',
  organization: '정리정돈',
  productiveness: '과제수행',
  responsibility: '책임감',
  anxiety: '불안',
  depression: '침울',
  volatility: '감정기복',
  curiosity: '지적 호기심',
  aesthetics: '심미성',
  imagination: '창의적 상상',
};

// 하위요인별 평균(1~5). facet 정보가 없는 문항(레거시 v1)은 건너뛰므로 v1 답안에는
// 빈 객체가 나온다. 반환 형태: { extraversion: { sociability: 4.2, ... }, ... }
export function computeBig5FacetScores(questions, answers) {
  const buckets = {};
  questions.forEach((question, index) => {
    const answer = answers[index];
    if (answer === undefined || answer === null || !question.dimension || !question.facet) return;
    const score = question.reverse ? 6 - answer : answer;
    if (!buckets[question.dimension]) buckets[question.dimension] = {};
    if (!buckets[question.dimension][question.facet]) buckets[question.dimension][question.facet] = [];
    buckets[question.dimension][question.facet].push(score);
  });

  const facetScores = {};
  Object.keys(buckets).forEach((dimension) => {
    facetScores[dimension] = {};
    Object.keys(buckets[dimension]).forEach((facet) => {
      const values = buckets[dimension][facet];
      facetScores[dimension][facet] = values.reduce((a, b) => a + b, 0) / values.length;
    });
  });
  return facetScores;
}

// 응답 타당도 지표. AI 분석 프롬프트와 교사용 해석에서 "이 결과를 얼마나 믿을 수 있는가"를
// 판단하는 근거로 쓴다.
// - longestRun: 같은 값 연속 최장 길이(일렬 찍기 탐지)
// - extremeRate/midRate: 1·5 응답 비율, 3 응답 비율
// - acquiescence: 역채점 반영 전 원응답 평균(1~5). 3.8 이상이면 예-편향 의심.
// - missingCount: 무응답 수
export function computeResponseValidity(answers, questions) {
  const valid = [];
  let missingCount = 0;
  for (let i = 0; i < questions.length; i++) {
    const answer = answers[i];
    if (answer >= 1 && answer <= 5) valid.push(answer);
    else missingCount++;
  }

  let longestRun = 0;
  let run = 0;
  let previous = null;
  valid.forEach((answer) => {
    run = answer === previous ? run + 1 : 1;
    previous = answer;
    if (run > longestRun) longestRun = run;
  });

  const extremeCount = valid.filter((a) => a === 1 || a === 5).length;
  const midCount = valid.filter((a) => a === 3).length;
  const mean = valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : 0;

  return {
    answeredCount: valid.length,
    missingCount,
    longestRun,
    extremeRate: valid.length > 0 ? extremeCount / valid.length : 0,
    midRate: valid.length > 0 ? midCount / valid.length : 0,
    acquiescence: mean,
  };
}

// 정채점 문항 평균과 역채점 문항(재코딩 후) 평균의 요인별 차이 평균(0~4).
// 솔직한 응답이면 두 값이 비슷해 0에 가깝고, 문항 내용과 무관하게 같은 답을 고르는
// 예-편향/무성의 응답이면 커진다(예: 전부 5 선택 → 차이 4). 균형 잡힌 역채점 문항이
// 있어야 계산 가능한, v2 문항은행의 핵심 타당도 지표다.
export function computeKeyedInconsistency(answers, questions) {
  const byDimension = {};
  questions.forEach((question, index) => {
    const answer = answers[index];
    if (!(answer >= 1 && answer <= 5) || !question.dimension) return;
    if (!byDimension[question.dimension]) byDimension[question.dimension] = { pos: [], rev: [] };
    if (question.reverse) byDimension[question.dimension].rev.push(6 - answer);
    else byDimension[question.dimension].pos.push(answer);
  });

  const diffs = [];
  Object.values(byDimension).forEach(({ pos, rev }) => {
    if (pos.length === 0 || rev.length === 0) return;
    const posMean = pos.reduce((a, b) => a + b, 0) / pos.length;
    const revMean = rev.reduce((a, b) => a + b, 0) / rev.length;
    diffs.push(Math.abs(posMean - revMean));
  });
  return diffs.length > 0 ? diffs.reduce((a, b) => a + b, 0) / diffs.length : null;
}

// 응답 신뢰도 종합 판정. grade: 'high'(믿을 수 있음) | 'medium'(참고) | 'low'(재검사 권장).
// reasons는 코드 배열 — 표시 문구는 UI/번역이 소유한다.
export function computeReliabilityReport(answers, questions) {
  const validity = computeResponseValidity(answers, questions);
  const keyedInconsistency = computeKeyedInconsistency(answers, questions);
  const reasons = [];
  let grade = 'high';
  const flag = (code, level) => {
    reasons.push(code);
    if (level === 'low') grade = 'low';
    else if (grade !== 'low') grade = 'medium';
  };

  if (validity.missingCount > 0) {
    flag('missing', validity.missingCount / questions.length > 0.1 ? 'low' : 'medium');
  }
  if (validity.longestRun >= 12) flag('straightline', 'low');
  else if (validity.longestRun >= 8) flag('straightline', 'medium');
  if (validity.midRate >= 0.9) flag('midrate', 'low');
  else if (validity.midRate >= 0.6) flag('midrate', 'medium');
  if (validity.extremeRate >= 0.9) flag('extreme', 'medium');
  if (validity.acquiescence >= 4.2 || (validity.answeredCount > 0 && validity.acquiescence <= 1.8)) {
    flag('acquiescence', 'medium');
  }
  if (keyedInconsistency !== null) {
    if (keyedInconsistency >= 2.2) flag('inconsistent', 'low');
    else if (keyedInconsistency >= 1.4) flag('inconsistent', 'medium');
  }

  return { grade, reasons, indicators: { ...validity, keyedInconsistency } };
}

// 답변 분포(극단값/중간값 선호)와 영역별 일관성(표준편차)을 분석한 텍스트.
export function computeAnswerPatternAnalysis(answers, questions) {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  answers.forEach((answer) => {
    if (answer >= 1 && answer <= 5) {
      distribution[answer]++;
    }
  });

  const extremeValues = distribution[1] + distribution[5];
  const moderateValues = distribution[2] + distribution[3] + distribution[4];

  const dimensions = {
    extraversion: [], agreeableness: [], conscientiousness: [], neuroticism: [], openness: [],
  };
  questions.forEach((question, index) => {
    if (answers[index] && question.dimension) {
      const score = question.reverse ? 6 - answers[index] : answers[index];
      dimensions[question.dimension].push(score);
    }
  });

  const consistencyAnalysis = {};
  Object.keys(dimensions).forEach((dimension) => {
    const values = dimensions[dimension];
    if (values.length > 0) {
      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
      consistencyAnalysis[dimension] = Math.sqrt(variance);
    }
  });

  let patternAnalysis = '';

  if (extremeValues > moderateValues) {
    patternAnalysis += '- 답변 패턴: 확실한 선택을 선호하는 경향 (극단값 선호)\n';
  } else {
    patternAnalysis += '- 답변 패턴: 신중하고 균형잡힌 선택을 하는 경향 (중간값 선호)\n';
  }

  const mostConsistent = Object.entries(consistencyAnalysis).sort((a, b) => a[1] - b[1])[0];
  const leastConsistent = Object.entries(consistencyAnalysis).sort((a, b) => b[1] - a[1])[0];

  if (mostConsistent) {
    patternAnalysis += `- 가장 일관된 영역: ${DIMENSION_NAMES[mostConsistent[0]] || mostConsistent[0]}\n`;
  }

  if (leastConsistent && leastConsistent[1] > 1.0) {
    patternAnalysis += `- 가장 다양한 영역: ${DIMENSION_NAMES[leastConsistent[0]] || leastConsistent[0]} (상황에 따라 다른 반응)\n`;
  }

  // 하위요인(facet) 프로파일 — v2 문항은행에서만 산출된다. 같은 요인 점수라도 어떤
  // 하위요인이 끌어올렸는지/내렸는지를 AI 분석이 구분할 수 있게 한다.
  const facetScores = computeBig5FacetScores(questions, answers);
  const facetLines = [];
  Object.keys(facetScores).forEach((dimension) => {
    const parts = Object.entries(facetScores[dimension])
      .map(([facet, score]) => `${FACET_NAMES[facet] || facet} ${score.toFixed(1)}`);
    if (parts.length > 0) {
      facetLines.push(`  · ${DIMENSION_NAMES[dimension] || dimension}: ${parts.join(', ')}`);
    }
  });
  if (facetLines.length > 0) {
    patternAnalysis += `- 하위요인 점수(1~5):\n${facetLines.join('\n')}\n`;
  }

  // 응답 타당도 — 해석 신뢰도에 영향을 주는 신호만 표기한다.
  const validity = computeResponseValidity(answers, questions);
  const cautions = [];
  if (validity.longestRun >= 8) cautions.push(`같은 답 ${validity.longestRun}개 연속(무성의 응답 가능성)`);
  if (validity.midRate >= 0.5) cautions.push('중간(보통) 응답이 절반 이상(신중 또는 회피 경향)');
  if (validity.extremeRate >= 0.8) cautions.push('거의 모든 문항에 극단값 응답');
  if (validity.acquiescence >= 3.8) cautions.push('전반적 동의 경향(예-편향) 가능성');
  if (validity.missingCount > 0) cautions.push(`무응답 ${validity.missingCount}개`);
  if (cautions.length > 0) {
    patternAnalysis += `- 해석 유의점: ${cautions.join(' / ')}\n`;
  }

  return patternAnalysis;
}

export function getPersonalityDescription(trait, score) {
  switch (trait) {
    case 'extraversion':
      if (score >= 4.0) return '활발하고 사교적이며 에너지가 넘쳐요';
      else if (score >= 3.5) return '친구들과 함께 있을 때 행복해요';
      else if (score >= 3.0) return '혼자 시간과 친구 시간을 적절히 좋아해요';
      else if (score >= 2.5) return '조용하고 신중한 편이에요';
      else return '혼자만의 시간을 소중히 여겨요';

    case 'agreeableness':
      if (score >= 4.0) return '다른 사람을 정말 잘 도와주고 배려해요';
      else if (score >= 3.5) return '다른 사람을 잘 도와주고 배려해요';
      else if (score >= 3.0) return '친구들과 협력하며 지내요';
      else if (score >= 2.5) return '공정하고 객관적으로 생각해요';
      else return '자신의 의견을 분명하게 표현해요';

    case 'conscientiousness':
      if (score >= 4.0) return '매우 계획적이고 책임감이 강해요';
      else if (score >= 3.5) return '계획적이고 책임감이 강해요';
      else if (score >= 3.0) return '때로는 계획적이고 때로는 자유로워요';
      else if (score >= 2.5) return '유연하고 자유로운 방식을 좋아해요';
      else return '즉흥적이고 창의적인 방식을 선호해요';

    case 'neuroticism':
      if (score >= 4.0) return '감정 기복이 있고 스트레스에 민감해요';
      else if (score >= 3.5) return '감정이 풍부하고 섬세해요';
      else if (score >= 3.0) return '감정적으로 보통 수준이에요';
      else if (score >= 2.5) return '대체로 차분하고 안정적이에요';
      else return '매우 차분하고 안정적이에요';

    case 'openness':
      if (score >= 4.0) return '새로운 경험을 정말 좋아해요';
      else if (score >= 3.5) return '새로운 경험을 좋아해요';
      else if (score >= 3.0) return '새로운 것과 익숙한 것을 적절히 좋아해요';
      else if (score >= 2.5) return '익숙한 것이 편안해요';
      else return '전통적이고 안정적인 것을 선호해요';

    default:
      return '특별한 성격을 가지고 있어요';
  }
}

export function getDetailedPersonalityDescription(trait, score) {
  switch (trait) {
    case 'extraversion':
      if (score >= 4.0) return '매우 활발하고 사교적인 성격으로 새로운 사람들과 만나는 것을 자연스럽게 즐긴다. 그룹 활동에서 리더십을 발휘하며 다른 사람들의 참여를 이끌어내는 능력이 뛰어나다. 에너지가 넘치고 표현력이 풍부하여 주변 사람들에게 긍정적인 영향을 주며, 발표나 토론 같은 활동에서 자신감을 보인다. 사람들과 함께 있을 때 더 많은 아이디어를 얻고 동기부여를 받는다. 다만 때로는 혼자만의 시간도 필요하다는 것을 배워가는 것이 중요하다.';
      else if (score >= 3.5) return '사람들과 어울리는 것을 좋아하고 새로운 친구를 사귀는데 어려움이 없는 활발한 성격이다. 팀 프로젝트나 그룹 활동에서 적극적으로 참여하며 다른 사람들과의 협력을 통해 더 좋은 결과를 만들어낸다. 자신의 생각과 감정을 표현하는 것을 주저하지 않으며, 학급에서 발표할 때도 자신감을 보인다. 친구들과 함께 놀 때 더 즐거워하고, 새로운 활동이나 게임을 제안하는 것을 좋아한다.';
      else if (score >= 3.0) return '사교적인 면과 내향적인 면이 적절히 균형을 이루고 있어 상황에 따라 다르게 행동할 수 있는 유연성을 가지고 있다. 친구들과 함께 있을 때는 활발하게 참여하지만, 혼자만의 시간도 필요로 하며 이 시간을 통해 생각을 정리한다. 새로운 환경에 잘 적응하며, 다양한 성격의 친구들과 어울릴 수 있는 능력이 있다. 때로는 리더 역할을 하기도 하고, 때로는 다른 사람을 지지하는 역할을 하기도 한다.';
      else if (score >= 2.5) return '조용하고 신중한 성격으로 깊이 있게 생각하는 것을 좋아한다. 많은 사람보다는 소수의 친구와 깊고 의미 있는 관계를 맺는 것을 선호한다. 혼자만의 시간을 통해 에너지를 충전하고 자신의 생각을 정리하는 능력이 뛰어나다. 신중하게 판단하고 차분하게 행동하며, 급하게 결정하기보다는 충분히 고민한 후 행동한다. 집중력이 좋아 혼자서 하는 활동에서 뛰어난 성과를 보이는 경우가 많다.';
      else return '매우 조용하고 내성적인 성격으로 혼자만의 시간을 매우 소중히 여긴다. 깊이 있는 사고를 통해 문제를 해결하는 능력이 뛰어나며, 내면의 세계가 풍부하다. 소수의 믿을 만한 사람들과 깊은 관계를 유지하며, 이러한 관계를 매우 소중히 생각한다. 관찰력이 뛰어나고 신중하게 행동하며, 자신만의 속도로 성장해나간다. 창의적인 활동이나 독서, 예술 등에서 특별한 재능을 보일 가능성이 높다.';

    case 'agreeableness':
      if (score >= 4.0) return '매우 친절하고 배려심이 깊어 다른 사람의 입장을 자연스럽게 이해하고 도우려고 노력한다. 친구가 어려움에 있을 때 진심으로 걱정하고 도움을 주려고 하며, 갈등 상황에서는 중재 역할을 잘 수행한다. 팀워크를 매우 중시하며 모든 사람이 편안함을 느낄 수 있도록 배려한다. 다른 사람의 감정을 민감하게 파악하는 능력이 뛰어나고, 상대방이 기분 나쁘지 않도록 항상 신경 쓴다. 친구들에게 신뢰받는 조언자 역할을 하는 경우가 많다.';
      else if (score >= 3.5) return '타인을 배려하고 도우려는 마음이 강하여 친구들이 편안함을 느낄 수 있도록 노력한다. 갈등이나 문제가 생겼을 때 화해를 이끌어내는 능력이 있으며, 친구들의 고민을 진심으로 들어주고 공감한다. 협력적인 성격으로 함께 일할 때 분위기를 좋게 만들며, 다른 사람의 의견을 존중하고 받아들이려고 한다. 공감 능력이 뛰어나 좋은 친구가 되며, 주변 사람들로부터 믿음직하다는 평가를 받는다.';
      else if (score >= 3.0) return '다른 사람과 적절히 협력하면서도 자신의 의견을 명확히 표현할 줄 아는 균형잡힌 성격이다. 상황에 따라 배려심을 보이기도 하고 필요할 때는 단호하게 행동하기도 한다. 친구들과의 관계에서 너무 일방적이지 않으며, 자신의 권리와 다른 사람의 권리를 모두 고려한다. 공정한 판단을 하려고 노력하며, 다양한 의견을 듣고 종합적으로 생각하는 능력이 있다.';
      else if (score >= 2.5) return '객관적이고 논리적으로 판단하는 능력이 뛰어나며 감정보다는 사실에 기반해서 결정을 내린다. 공정성을 매우 중시하여 편견 없이 상황을 바라보려고 하며, 자신의 의견을 분명하고 논리적으로 표현한다. 비판적 사고력이 있어 문제의 핵심을 파악하고 해결책을 찾는데 도움이 된다. 타인의 감정에 휘둘리지 않고 원칙에 따라 행동하며, 때로는 어려운 결정도 내릴 수 있는 용기가 있다.';
      else return '매우 독립적이고 자신의 의견과 신념을 확고히 가지고 있다. 경쟁적인 상황에서 강점을 발휘하며, 목표 달성을 위해 단호하고 결단력 있게 행동한다. 자신의 이익과 목표를 분명히 알고 있으며, 이를 달성하기 위해 적극적으로 노력한다. 리더십이 있고 다른 사람을 이끌어가는 능력이 있지만, 때로는 다른 사람의 의견도 듣고 타협하는 것이 더 좋은 결과를 가져올 수 있다는 것을 배워가는 것이 중요하다.';

    case 'conscientiousness':
      if (score >= 4.0) return '매우 체계적이고 계획적인 성격으로 목표를 명확히 세우고 단계별로 실행해나가는 능력이 뛰어나다. 숙제나 과제를 미루지 않고 꾸준히 노력하여 좋은 결과를 얻는 경우가 많다. 약속과 규칙을 매우 중요하게 생각하며 철저히 지키려고 한다. 자기관리 능력이 뛰어나 시간을 효율적으로 사용하고, 물건 정리도 잘한다. 친구들에게 믿음직하다는 평가를 받으며, 맡은 일에 대한 책임감이 매우 강하다.';
      else if (score >= 3.5) return '체계적이고 계획적으로 일을 처리하는 것을 선호하며, 목표를 세우고 그것을 달성하기 위해 꾸준히 노력한다. 약속을 지키는 것을 중요하게 생각하고 다른 사람과의 신뢰를 소중히 여긴다. 맡은 일에 대한 책임감이 강하여 끝까지 해내려고 노력한다. 계획 없이 행동하기보다는 미리 생각하고 준비하는 것을 좋아하며, 이러한 습관 덕분에 좋은 성과를 내는 경우가 많다.';
      else if (score >= 3.0) return '계획적인 면과 즉흥적인 면이 적절히 조화를 이루고 있어 상황에 따라 유연하게 대응할 수 있다. 중요한 일은 계획을 세워서 체계적으로 접근하지만, 때로는 즉석에서 결정을 내리기도 한다. 규칙을 지키는 것도 중요하지만 상황에 따라서는 융통성을 발휘할 줄도 안다. 적응력이 좋아서 다양한 환경에서 자신만의 방식을 찾아간다.';
      else if (score >= 2.5) return '창의적이고 유연한 사고를 가지고 있어 정해진 틀보다는 자유로운 방식으로 문제를 해결하는 것을 선호한다. 즉흥적인 상황에 잘 적응하며 새로운 아이디어를 빠르게 떠올린다. 너무 세세한 계획보다는 큰 틀에서 생각하고 상황에 따라 융통성 있게 행동한다. 고정된 방식보다는 다양한 방법을 시도해보는 것을 좋아하며, 이를 통해 독특하고 참신한 결과를 만들어내기도 한다.';
      else return '매우 유연하고 자유로운 성격으로 창의적인 아이디어가 풍부하다. 정해진 규칙이나 계획보다는 그 순간의 영감을 따라 행동하는 것을 좋아하며, 즉흥적인 상황을 즐긴다. 틀에 박힌 방식보다는 항상 새로운 방법을 찾으려고 하며, 이러한 특성 덕분에 남들이 생각하지 못한 독창적인 아이디어를 내는 경우가 많다. 자유로운 환경에서 더욱 빛을 발하며, 변화와 다양성을 추구한다.';

    case 'neuroticism':
      if (score >= 4.0) return '감정이 풍부하고 민감한 성격으로 다양한 상황에서 깊이 있게 느끼고 반응한다. 스트레스나 어려운 상황에서 다른 사람보다 더 강하게 반응할 수 있지만, 이는 감정이 풍부하다는 것을 의미하기도 한다. 예술적 감성이 뛰어나고 창의적 표현력이 좋아서 그림, 음악, 글쓰기 등에서 특별한 재능을 보일 수 있다. 다른 사람의 감정도 잘 이해하고 공감하는 능력이 있어서 좋은 친구가 될 수 있다. 감정 조절 방법을 배우고 연습하면 더욱 안정감을 느낄 수 있다.';
      else if (score >= 3.5) return '감정이 풍부하고 섬세한 마음을 가지고 있어 다른 사람의 기분이나 상황을 잘 파악한다. 친구가 슬프거나 기쁠 때 함께 느끼고 공감하는 능력이 뛰어나며, 이런 특성 때문에 주변 사람들이 마음을 털어놓기 좋아한다. 예술적 감성이 있어 아름다운 것에 대한 감각이 뛰어나고, 창의적인 활동에서 좋은 결과를 낸다. 때로는 걱정이 많을 수 있지만, 이는 신중하고 배려심이 깊다는 증거이기도 하다.';
      else if (score >= 3.0) return '감정적으로 보통 수준의 안정성을 보이며 대부분의 상황에서 차분하게 대응한다. 스트레스를 받을 때도 있지만 대체로 잘 관리하며, 필요할 때는 감정을 표현하고 필요할 때는 침착함을 유지한다. 친구들과의 관계에서도 감정적으로 치우치지 않고 균형을 잘 맞추며, 상황에 따라 적절하게 반응한다. 전반적으로 안정된 정서 상태를 유지하면서도 필요한 순간에는 진정성 있는 감정을 보여준다.';
      else if (score >= 2.5) return '대체로 감정적으로 안정되어 있고 스트레스나 어려운 상황을 잘 관리하는 능력이 있다. 차분하고 침착한 성격으로 급한 상황에서도 당황하지 않고 냉정하게 판단한다. 감정에 휘둘리기보다는 논리적으로 생각하고 행동하며, 다른 사람들에게 안정감을 주는 역할을 한다. 정신적으로 강하고 회복력이 좋아서 실패나 좌절을 겪어도 빠르게 다시 일어선다. 어려운 상황에서 친구들을 도와주고 지지해주는 역할을 잘한다.';
      else return '매우 안정적이고 차분한 성격으로 거의 모든 상황에서 흔들리지 않는 마음의 평정을 유지한다. 스트레스가 많은 상황에서도 냉정하게 판단하고 합리적으로 행동하며, 감정 조절 능력이 매우 뛰어나다. 다른 사람들이 당황하거나 불안해할 때 침착함을 유지하며 상황을 정리하고 해결책을 찾는 역할을 한다. 위기 상황에서 리더 역할을 할 수 있는 능력이 있으며, 주변 사람들에게 큰 안정감과 신뢰감을 준다.';

    case 'openness':
      if (score >= 4.0) return '매우 창의적이고 호기심이 넘치는 성격으로 새로운 아이디어와 경험을 적극적으로 추구한다. 상상력이 풍부하여 다른 사람들이 생각하지 못한 독특하고 참신한 아이디어를 자주 떠올린다. 예술, 음악, 문학 등에 대한 감성이 뛰어나고 혁신적인 사고를 한다. 기존의 방식에 만족하지 않고 항상 더 나은 방법이나 새로운 가능성을 탐구한다. 다양한 분야에 관심이 많아 폭넓은 지식을 쌓아가며, 변화와 도전을 즐긴다.';
      else if (score >= 3.5) return '새로운 경험과 도전을 즐기며 호기심이 많아 다양한 것들에 관심을 보인다. 창의적이고 상상력이 풍부하여 독창적인 아이디어를 잘 만들어내며, 문제를 해결할 때도 참신한 방법을 찾으려고 한다. 예술적 활동이나 새로운 취미에 관심이 많고, 배우는 것을 즐긴다. 기존의 방식도 존중하지만 더 나은 방법이 있다면 시도해보려는 마음가짐을 가지고 있다. 변화에 잘 적응하고 새로운 환경에서도 흥미를 찾는다.';
      else if (score >= 3.0) return '새로운 것에 대한 관심과 안정성을 적절히 조화시키는 균형잡힌 사고를 가지고 있다. 때로는 새로운 경험을 추구하고 참신한 아이디어에 흥미를 보이지만, 때로는 검증된 방식이나 익숙한 방법을 선호하기도 한다. 상황에 따라 창의적으로 접근하기도 하고 전통적인 방식을 따르기도 하며, 이러한 유연성 덕분에 다양한 환경에서 적응을 잘한다. 새로움과 안정성 사이에서 적절한 균형을 찾아간다.';
      else if (score >= 2.5) return '안정적이고 신뢰할 수 있는 환경을 선호하며 검증된 방식을 따르는 것을 좋아한다. 전통적인 방법을 존중하고 체계적으로 학습하며, 급진적인 변화보다는 점진적인 발전을 선호한다. 실용적이고 현실적인 사고를 가지고 있어 확실하고 안전한 결과를 추구한다. 새로운 것보다는 이미 잘 알고 있는 것을 깊이 있게 파고드는 것을 좋아하며, 이를 통해 전문성을 기를 수 있다. 안정감을 주는 환경에서 더욱 능력을 발휘한다.';
      else return '매우 전통적이고 보수적인 성향을 가지고 있어 검증되고 확실한 방법을 선호한다. 안정성을 가장 중시하며 급작스러운 변화보다는 천천히 신중하게 접근하는 것을 좋아한다. 현실적이고 실용적인 사고를 통해 확실한 결과를 추구하며, 위험보다는 안전을 택한다. 기존의 규칙과 방식을 존중하고 따르며, 이를 통해 신뢰할 수 있는 성과를 만들어낸다. 변화보다는 안정을 추구하지만, 이는 신중하고 책임감 있는 태도를 의미하기도 한다.';

    default:
      return '독특하고 특별한 성격적 특성을 가지고 있습니다.';
  }
}

const IMPROVED_TRAIT_DESCRIPTIONS = {
  extraversion: {
    very_high: `매우 활발하고 에너지가 넘치며, 어떤 상황에서도 적극적으로 참여합니다. 새로운 사람을 만나는 것을 매우 좋아하고, 큰 그룹에서도 자신감 있게 행동합니다. 자연스럽게 리더십을 발휘하며, 다른 사람들을 이끌고 동기부여하는 능력이 뛰어납니다. 말하기를 좋아하고 자신의 감정을 풍부하게 표현하며, 모임이나 조별 활동에서 중심 역할을 합니다.`,
    high: `새로운 사람들과 쉽게 친해지고 그룹 활동에서 적극적으로 참여합니다. 다른 사람들과 함께 있을 때 더 많은 에너지를 얻으며, 자신의 생각과 감정을 자연스럽게 표현합니다. 학교에서 발표나 토론 시간에 주저하지 않고 의견을 말하며, 친구들 사이에서 리더 역할을 하는 경우가 많습니다. 사교적이고 활발한 성격으로 주변 사람들에게 긍정적인 영향을 미칩니다.`,
    medium: `상황에 따라 적절히 사교적이거나 조용한 모습을 보입니다. 친한 친구들과는 활발하게 대화하지만, 낯선 사람들 앞에서는 처음에 조심스러워합니다. 그룹 활동에서는 필요할 때 의견을 제시하고, 혼자만의 시간도 중요하게 생각합니다. 균형 잡힌 사회성으로 다양한 상황에 잘 적응하며, 깊이 있는 인간관계를 형성하는 능력을 보입니다.`,
    low: `조용하고 사려 깊은 성격으로 소수의 친한 친구들과 깊은 관계를 선호합니다. 혼자만의 시간을 통해 에너지를 충전하며, 신중하게 생각한 후에 행동하는 편입니다. 수업 시간에는 주로 듣는 역할을 하지만, 깊이 있는 통찰력을 보여줍니다. 내향적인 성격이지만 진실한 관계를 소중히 여기고, 집중력이 뛰어나 혼자서도 과제를 잘 해냅니다.`,
    very_low: `매우 조용하고 내성적인 성격으로, 혼자 있는 시간을 가장 편안해합니다. 큰 그룹보다는 한두 명의 가까운 친구와 깊은 대화를 나누는 것을 선호합니다. 새로운 사람을 만나거나 낯선 환경에 적응하는 데 시간이 필요하지만, 한번 친해지면 매우 진실하고 깊은 관계를 형성합니다. 관찰력이 뛰어나고 깊이 있게 사고하는 능력이 있습니다.`,
  },
  agreeableness: {
    very_high: `매우 이타적이고 친화적인 성격으로, 다른 사람의 행복을 자신의 행복처럼 여깁니다. 갈등 상황에서는 언제나 평화로운 해결책을 찾으려 노력하며, 타인의 감정에 매우 민감하게 반응합니다. 자신의 이익을 포기하더라도 다른 사람을 돕는 것을 주저하지 않으며, 누구에게나 따뜻하고 친절하게 대합니다. 공감 능력이 매우 뛰어나 자연스럽게 조정자나 중재자 역할을 맡게 됩니다.`,
    high: `다른 사람의 감정을 잘 이해하고 배려하는 마음이 깊습니다. 친구가 어려움에 처했을 때 가장 먼저 도움을 주려고 하며, 갈등 상황에서는 평화로운 해결 방법을 찾으려 노력합니다. 협동 활동에서는 팀워크를 중시하고 다른 사람의 의견을 존중합니다. 따뜻하고 친절한 성격으로 친구들에게 신뢰받으며, 공감 능력이 뛰어나 좋은 상담자 역할을 합니다.`,
    medium: `상황에 따라 협력적이거나 경쟁적인 모습을 적절히 보입니다. 대부분의 경우 다른 사람을 배려하지만, 자신의 의견이 중요할 때는 확실히 표현합니다. 친구들과의 관계에서 균형을 잘 맞추며, 필요할 때는 도움을 주고받습니다. 타인의 감정을 이해하려 노력하면서도 자신의 입장을 지킬 줄 아는 균형감 있는 성격입니다.`,
    low: `독립적이고 경쟁적인 성격으로 자신의 목표 달성을 중요하게 생각합니다. 다른 사람의 의견보다는 자신의 판단을 신뢰하며, 솔직하게 자신의 생각을 표현합니다. 때로는 직설적일 수 있지만, 이는 정직하고 진실한 성격에서 나오는 것입니다. 리더십을 발휘할 때가 많으며, 자신만의 확고한 기준을 가지고 행동합니다.`,
    very_low: `매우 독립적이고 자기주장이 강한 성격으로, 자신의 관점과 목표를 최우선으로 생각합니다. 다른 사람의 감정보다는 객관적 사실과 논리를 중시하며, 자신의 신념에 따라 행동합니다. 타협보다는 명확한 결론을 선호하고, 필요시 단호하게 의견을 표현하는 것을 두려워하지 않습니다. 경쟁 상황에서 강한 면모를 보이며, 개인적 성취에 대한 동기가 높습니다.`,
  },
  conscientiousness: {
    very_high: `매우 체계적이고 완벽주의적인 성격으로, 모든 일을 계획적이고 철저하게 처리합니다. 세부 사항까지 놓치지 않고 꼼꼼히 챙기며, 정해진 규칙과 일정을 엄격히 지킵니다. 목표 달성을 위해 끈기 있게 노력하고, 높은 기준을 스스로에게 적용합니다. 매우 신뢰할 수 있고 책임감이 강해서 어떤 일이든 맡으면 완벽하게 해내려고 합니다.`,
    high: `계획을 세우고 실행하는 능력이 뛰어나며, 책임감이 매우 강합니다. 숙제나 과제를 미루지 않고 꼼꼼히 해내며, 약속한 것은 반드시 지키려고 노력합니다. 정리정돈을 잘하고 시간 관리 능력이 우수해서 효율적으로 일을 처리합니다. 목표를 설정하면 끝까지 포기하지 않는 끈기를 보이며, 성실한 태도로 주변 사람들에게 좋은 본보기가 됩니다.`,
    medium: `대부분의 경우 성실하게 일을 처리하지만, 때로는 융통성을 발휘하기도 합니다. 중요한 과제는 책임감을 가지고 완수하되, 완벽함보다는 적절한 수준에서 만족합니다. 계획을 세우는 것을 좋아하지만 상황에 따라 변경할 줄도 압니다. 균형 잡힌 성실함으로 스트레스받지 않으면서도 필요한 일들을 잘 해냅니다.`,
    low: `자유롭고 창의적인 성격으로 융통성 있게 상황에 대처합니다. 엄격한 계획보다는 즉흥적인 아이디어를 선호하며, 새로운 방법을 시도하는 것을 좋아합니다. 때로는 세부 사항을 놓칠 수 있지만, 독창적인 접근법으로 문제를 해결하는 능력이 있습니다. 자발적이고 모험적인 성격으로 예상치 못한 상황에서도 잘 적응합니다.`,
    very_low: `매우 자유분방하고 즉흥적인 성격으로, 정해진 계획이나 규칙에 얽매이는 것을 불편해합니다. 창의성과 유연성을 중시하며, 그 순간의 기분이나 영감에 따라 행동하는 것을 선호합니다. 틀에 박힌 방식보다는 새롭고 독창적인 접근을 시도하며, 변화와 다양성을 추구합니다. 예술적이고 창의적인 활동에서 뛰어난 능력을 발휘할 수 있습니다.`,
  },
  neuroticism: {
    very_high: `매우 안정적이고 평온한 성격으로, 어떤 어려운 상황에서도 흔들림 없이 침착함을 유지합니다. 극도의 스트레스 상황에서도 빠르게 회복하고 긍정적으로 대처하며, 주변 사람들에게 큰 안정감을 제공합니다. 변화나 위기 상황을 오히려 기회로 보는 낙관적 사고를 가지고 있으며, 감정 기복이 거의 없어 일관된 모습을 보입니다.`,
    high: `마음이 편안하고 안정적인 성격으로 어려운 상황에서도 침착함을 유지합니다. 스트레스를 받더라도 금세 회복하며, 감정 조절 능력이 뛰어납니다. 새로운 환경이나 변화에도 잘 적응하고, 자신감 있게 도전합니다. 낙관적인 성향으로 문제 상황에서도 긍정적인 면을 찾으려 노력하며, 주변 사람들에게도 안정감을 줍니다.`,
    medium: `대부분의 상황에서 감정을 적절히 조절하며, 스트레스 상황에 적당히 잘 대처합니다. 때로는 걱정이나 불안감을 느낄 수 있지만, 시간이 지나면 스스로 극복해냅니다. 변화나 새로운 상황에 대해서는 처음에는 조심스러워하지만 점차 적응합니다. 균형 잡힌 감정 상태로 안정적인 인간관계를 유지합니다.`,
    low: `감정이 풍부하고 예민한 성격으로 상황에 민감하게 반응합니다. 스트레스나 변화에 대해 걱정하는 경우가 있지만, 이는 세심하고 신중한 성격에서 나오는 것입니다. 감정 표현이 풍부해서 예술적 재능을 보일 수 있으며, 다른 사람의 감정 변화도 잘 알아차립니다. 충분한 휴식과 안정적인 환경에서 최고의 능력을 발휘합니다.`,
    very_low: `매우 민감하고 감정 기복이 큰 성격으로, 주변 환경의 변화에 강하게 반응합니다. 스트레스 상황에서 불안이나 걱정을 많이 느끼지만, 이는 풍부한 감수성과 섬세함에서 비롯된 것입니다. 감정 표현이 매우 풍부하고 깊이 있어 예술적, 창작적 활동에서 뛰어난 재능을 발휘할 수 있습니다. 충분한 지지와 이해가 있는 환경에서 최상의 능력을 보입니다.`,
  },
  openness: {
    very_high: `매우 창의적이고 혁신적인 성격으로, 항상 새로운 가능성을 탐색합니다. 상상력이 매우 풍부하고 독창적인 아이디어로 가득하며, 예술적 감각이 뛰어납니다. 기존의 틀을 깨는 것을 두려워하지 않고 혁신적인 접근을 시도하며, 추상적이고 철학적인 사고를 즐깁니다. 문화적 다양성을 추구하고 새로운 경험에 대한 갈증이 매우 큽니다.`,
    high: `호기심이 많고 새로운 것을 배우는 것을 좋아합니다. 상상력이 풍부하고 창의적인 아이디어를 자주 제시하며, 예술이나 문화 활동에 관심이 많습니다. 기존의 방식에 만족하지 않고 더 나은 방법을 찾으려 노력하며, 다양한 관점에서 문제를 바라봅니다. 변화를 두려워하지 않고 새로운 경험을 적극적으로 받아들이는 모험적인 성격입니다.`,
    medium: `새로운 것과 익숙한 것 사이에서 적절한 균형을 유지합니다. 흥미로운 아이디어나 활동에는 관심을 보이지만, 완전히 새로운 것보다는 어느 정도 익숙한 것을 선호합니다. 창의적인 면과 실용적인 면을 모두 가지고 있어서 상황에 맞게 적절히 대응합니다. 안정성과 새로움의 조화를 추구하는 균형 잡힌 성격입니다.`,
    low: `전통적이고 실용적인 성격으로 검증된 방법을 선호합니다. 신중하고 현실적인 접근을 통해 안정적인 결과를 만들어내며, 체계적이고 논리적으로 사고합니다. 급작스러운 변화보다는 점진적인 발전을 선호하고, 확실한 근거가 있는 정보를 신뢰합니다. 꾸준하고 일관된 성격으로 믿을 만한 친구이자 동료가 됩니다.`,
    very_low: `매우 전통적이고 보수적인 성격으로, 확실하고 검증된 방법을 강하게 선호합니다. 안정성과 예측 가능성을 매우 중시하며, 급진적인 변화나 새로운 아이디어에 대해 신중한 태도를 보입니다. 체계적이고 논리적인 사고를 바탕으로 현실적인 문제 해결에 집중하며, 실용성과 효율성을 추구합니다. 일관성 있고 믿을 수 있는 성격으로 안정적인 환경을 조성하는 능력이 뛰어납니다.`,
  },
};

function levelFromScore(trait, score) {
  const effectiveScore = trait === 'neuroticism' ? 5 - score : score;
  if (effectiveScore >= 4.2) return 'very_high';
  if (effectiveScore >= 3.4) return 'high';
  if (effectiveScore >= 2.6) return 'medium';
  if (effectiveScore >= 1.8) return 'low';
  return 'very_low';
}

// 점수 기반 "개선된"(% 반복 없는) 장문 특성 설명. neuroticism은 안정성으로 역산해서 단계를 정한다.
export function getImprovedPersonalityDescription(trait, score) {
  const level = levelFromScore(trait, score);
  return IMPROVED_TRAIT_DESCRIPTIONS[trait][level];
}

export function generateImprovedTraitDescriptionsFallback(scores) {
  const descriptions = {};
  const traits = ['extraversion', 'agreeableness', 'conscientiousness', 'neuroticism', 'openness'];
  for (const trait of traits) {
    descriptions[trait] = getImprovedPersonalityDescription(trait, scores[trait] || 3);
  }
  return descriptions;
}

const FALLBACK_ANALYSIS_TRAIT_NAMES = {
  extraversion: '활발한 성격',
  agreeableness: '다정한 성격',
  conscientiousness: '계획적인 성격',
  neuroticism: '정서안정성',
  openness: '새로운 것을 좋아하는 성격',
};

// 종합 성격 분석(AI 호출 실패 시 폴백) — 가장 높은 두 trait 이름을 문장에 끼워 넣는다.
export function generatePersonalityAnalysisFallback(scores) {
  const topTraits = getTopTraits(scores, 2);

  let analysis = '균형잡힌 성격 특성을 보이며, ';
  if (topTraits.length > 0) {
    const topTrait = FALLBACK_ANALYSIS_TRAIT_NAMES[topTraits[0]] || topTraits[0];
    analysis += `특히 ${topTrait} 면에서 두드러진 특징을 나타낸다. `;
  }
  analysis += '이러한 성격 특성은 학교생활과 친구 관계에서 긍정적인 영향을 미치며, ';
  analysis += '자신만의 고유한 강점을 바탕으로 지속적인 성장이 기대된다.';

  return analysis;
}
