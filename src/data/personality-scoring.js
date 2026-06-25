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
