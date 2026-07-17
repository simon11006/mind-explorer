import { getPersonalityQuestionsForAnswerCount } from './personality-questions-bank.js';
import { computeBig5FacetScores, computeReliabilityReport } from './personality-scoring.js';

export const PERSONALITY_DOMAINS = [
  { key: 'extraversion', name: '외향성', lowPole: '신중하고 조용함', highPole: '활발하고 표현적임', summary: '사람들과 어울리고 활동에 참여하며 에너지를 얻는 경향' },
  { key: 'agreeableness', name: '친화성', lowPole: '독립적이고 직선적임', highPole: '배려하고 협력적임', summary: '타인을 신뢰하고 배려하며 조화롭게 협력하는 경향' },
  { key: 'conscientiousness', name: '성실성', lowPole: '유연하고 즉흥적임', highPole: '계획하고 책임감 있게 수행함', summary: '목표를 세우고 계획적으로 과제를 끝까지 수행하는 경향' },
  { key: 'neuroticism', name: '정서안정성', lowPole: '정서 자극에 민감함', highPole: '차분하고 회복이 빠름', summary: '걱정이나 스트레스 상황에서 감정을 조절하고 회복하는 경향' },
  { key: 'openness', name: '개방성', lowPole: '익숙하고 구체적인 것을 선호함', highPole: '새롭고 창의적인 것을 선호함', summary: '새로운 생각과 경험을 탐색하고 상상하는 경향' },
];

const FACET_META = {
  sociability: ['사교성', '친구들과 어울리며 관계에서 에너지를 얻는 정도'],
  assertiveness: ['자기주장', '자기 생각을 분명하게 말하고 앞장서는 정도'],
  energy: ['활력', '활동을 시작하고 지속하는 에너지의 정도'],
  compassion: ['공감', '다른 사람의 감정과 어려움을 알아차리는 정도'],
  respectfulness: ['공손·화합', '규칙과 타인의 입장을 존중하며 갈등을 조절하는 정도'],
  trust: ['신뢰', '사람의 선의와 약속을 믿고 관계를 맺는 정도'],
  organization: ['정리정돈', '물건과 일의 순서를 체계적으로 관리하는 정도'],
  productiveness: ['과제수행', '해야 할 일을 시작하고 끝까지 해내는 정도'],
  responsibility: ['책임감', '약속과 맡은 역할을 성실하게 지키는 정도'],
  anxiety: ['불안 조절', '걱정되는 상황에서도 마음을 가라앉히는 정도'],
  depression: ['기분 회복', '속상하거나 가라앉은 마음에서 다시 회복하는 정도'],
  volatility: ['감정 균형', '감정 변화가 있을 때 반응을 조절하는 정도'],
  curiosity: ['지적 호기심', '궁금한 것을 탐색하고 깊이 알아보려는 정도'],
  aesthetics: ['심미성', '예술과 아름다운 표현을 느끼고 즐기는 정도'],
  imagination: ['창의적 상상', '새로운 장면과 아이디어를 떠올리는 정도'],
};

const DOMAIN_GUIDANCE = {
  extraversion: {
    high: ['사람들과 함께 말하고 움직이는 활동에서 에너지가 살아날 가능성이 있습니다.', '전체 모둠과 자유 활동에서 발언·주도 기회가 고르게 나타나는지 확인합니다.', '참여 기회를 주되 생각을 조용히 정리할 시간도 함께 제공합니다.'],
    mid: ['함께하는 활동과 혼자 집중하는 활동을 상황에 따라 오갈 가능성이 있습니다.', '낯선 모둠과 익숙한 친구 사이에서 참여 방식이 달라지는지 확인합니다.', '발표·토의·개별 정리를 섞어 학생이 편한 참여 방식을 찾게 합니다.'],
    low: ['먼저 관찰하고 생각을 정리한 뒤 조심스럽게 참여할 가능성이 있습니다.', '큰 모둠보다 짝 활동이나 글쓰기에서 생각을 더 잘 드러내는지 확인합니다.', '갑작스러운 발표보다 예고, 준비 시간, 작은 모둠의 발언 기회를 제공합니다.'],
  },
  agreeableness: {
    high: ['상대의 마음과 관계의 조화를 고려해 협력하려는 경향이 나타날 수 있습니다.', '양보가 잦아 자신의 요구를 말하지 못하거나 갈등을 피하는 장면이 있는지 확인합니다.', '배려를 인정하면서도 거절과 자기 의견 표현을 안전하게 연습하게 합니다.'],
    mid: ['협력과 자기주장을 관계와 과제에 따라 비교적 유연하게 선택할 수 있습니다.', '친한 친구, 낯선 친구, 경쟁 상황에서 갈등 해결 방식이 달라지는지 확인합니다.', '근거를 들어 의견을 말하고 상대 의견을 다시 확인하는 대화 구조를 제공합니다.'],
    low: ['관계의 조화보다 사실, 기준, 자기 판단을 먼저 내세울 가능성이 있습니다.', '솔직한 표현이 친구에게 날카롭게 전달되거나 협력 요청을 거절하는 장면을 확인합니다.', '옳고 그름만 묻기보다 상대의 느낌과 공동 목표를 함께 말하도록 돕습니다.'],
  },
  conscientiousness: {
    high: ['계획과 약속을 지키며 과제를 완성하려는 경향이 비교적 뚜렷할 수 있습니다.', '실수나 일정 변경에 지나치게 부담을 느끼거나 융통성이 줄어드는지 확인합니다.', '책임감을 인정하되 수정과 시행착오도 학습 과정임을 분명히 알려줍니다.'],
    mid: ['과제의 흥미와 구조에 따라 계획성과 즉흥성이 함께 나타날 수 있습니다.', '좋아하는 과제와 반복 과제에서 시작·지속·마무리 방식이 달라지는지 확인합니다.', '짧은 체크리스트와 선택 가능한 순서를 제공해 자기 관리 방식을 찾게 합니다.'],
    low: ['정해진 순서보다 그때의 흥미와 상황에 따라 유연하게 움직일 가능성이 있습니다.', '과제를 이해했지만 시작이 늦거나 준비물·마무리를 놓치는 장면이 있는지 확인합니다.', '해야 할 일을 작게 나누고 시작 신호와 중간 확인 지점을 눈에 보이게 제공합니다.'],
  },
  neuroticism: {
    high: ['걱정이나 속상함이 생겨도 비교적 차분하게 조절하고 회복할 가능성이 있습니다.', '겉으로 침착해 보여도 도움을 요청하지 않고 감정을 참는 장면이 있는지 확인합니다.', '스스로 해결할 시간을 존중하면서 필요한 경우 도움을 요청하는 방법도 알려줍니다.'],
    mid: ['일상에서는 안정적이지만 부담의 크기와 관계 상황에 따라 반응이 달라질 수 있습니다.', '시험, 발표, 갈등처럼 긴장이 커지는 상황에서 회복에 필요한 시간을 확인합니다.', '감정의 이름, 몸의 신호, 도움이 되는 진정 방법을 미리 함께 정해둡니다.'],
    low: ['걱정·실망·갈등 같은 자극을 빠르고 크게 느끼며 회복에 시간이 필요할 수 있습니다.', '어떤 상황과 말이 긴장을 높이는지, 몸과 행동에 먼저 나타나는 신호가 무엇인지 확인합니다.', '예측 가능한 안내와 짧은 진정 시간을 제공하고 감정이 가라앉은 뒤 해결을 돕습니다.'],
  },
  openness: {
    high: ['새로운 생각과 표현을 탐색하고 여러 가능성을 떠올리는 데 흥미를 느낄 수 있습니다.', '아이디어는 풍부하지만 조건을 놓치거나 반복 연습에서 흥미가 빨리 줄어드는지 확인합니다.', '다양한 방법을 허용하되 과제의 필수 조건과 마무리 기준은 분명히 제시합니다.'],
    mid: ['새로운 아이디어와 익숙한 방법을 과제에 따라 균형 있게 사용할 가능성이 있습니다.', '개방형 과제와 정답이 정해진 과제 중 어디에서 몰입이 높아지는지 확인합니다.', '기본 방법을 익힌 뒤 변형하거나 선택할 기회를 단계적으로 제공합니다.'],
    low: ['익숙하고 구체적이며 절차가 분명한 활동에서 편안함을 느낄 가능성이 있습니다.', '낯선 과제나 답이 여러 개인 질문에서 주저하거나 정답을 먼저 찾는지 확인합니다.', '예시와 기준을 먼저 보여준 뒤 한 가지씩 다른 방법을 시도하게 합니다.'],
  },
};

function guidanceLevel(score) {
  if (score == null) return 'mid';
  if (score >= 56) return 'high';
  if (score <= 45) return 'low';
  return 'mid';
}

function facetPattern(facets) {
  if (facets.length < 2) return '';
  const sorted = [...facets].sort((a, b) => b.score - a.score);
  const highest = sorted[0];
  const lowest = sorted.at(-1);
  const gap = highest.score - lowest.score;
  if (gap < 15) return `세 하위요인이 ${gap}점 이내로 모여 있어 비교적 고른 모습을 보입니다.`;
  return `${highest.name}(${highest.score})이 ${lowest.name}(${lowest.score})보다 ${gap}점 높습니다. 전체요인 점수만으로 묶지 말고 두 행동을 따로 관찰할 필요가 있습니다.`;
}

function profileHighlights(domains) {
  const scored = domains.filter((domain) => domain.score != null);
  if (scored.length === 0) return [];
  const directional = [...scored].sort((a, b) => Math.abs(b.score - 50) - Math.abs(a.score - 50));
  const primary = directional[0];
  const primaryPole = primary.score >= 50 ? primary.highPole : primary.lowPole;
  const contrasts = scored
    .filter((domain) => domain.facets.length > 1)
    .map((domain) => {
      const facets = [...domain.facets].sort((a, b) => b.score - a.score);
      return { domain, high: facets[0], low: facets.at(-1), gap: facets[0].score - facets.at(-1).score };
    })
    .sort((a, b) => b.gap - a.gap);

  const items = [
    { label: '가장 뚜렷한 방향', text: `${primary.name}에서 '${primaryPole}' 쪽 경향이 상대적으로 두드러집니다. 상황이 달라져도 같은 모습인지 관찰로 확인합니다.` },
  ];
  if (directional.length > 1) {
    const secondary = directional[1];
    const secondaryPole = secondary.score >= 50 ? secondary.highPole : secondary.lowPole;
    items.push({ label: '함께 볼 요인', text: `${primary.name}의 '${primaryPole}' 경향과 ${secondary.name}의 '${secondaryPole}' 경향이 학습·관계 상황에서 어떻게 함께 나타나는지 살펴봅니다.` });
  }
  if (contrasts[0]?.gap >= 15) {
    const contrast = contrasts[0];
    items.push({ label: '하위요인 대비', text: `${contrast.domain.name} 안에서 ${contrast.high.name}(${contrast.high.score})과 ${contrast.low.name}(${contrast.low.score})의 차이가 ${contrast.gap}점으로 가장 큽니다.` });
  }
  return items;
}

export function toReportScore(key, score) {
  if (!Number.isFinite(Number(score))) return null;
  const raw = key === 'neuroticism' ? 5 - Number(score) : Number(score) - 1;
  return Math.max(0, Math.min(100, Math.round((raw / 4) * 100)));
}

export function scoreBand(score) {
  if (score == null) return { key: 'unknown', label: '자료 없음' };
  if (score >= 76) return { key: 'very-high', label: '매우 높음' };
  if (score >= 56) return { key: 'high', label: '높음' };
  if (score >= 46) return { key: 'mid', label: '보통' };
  if (score >= 26) return { key: 'low', label: '낮음' };
  return { key: 'very-low', label: '매우 낮음' };
}

function facetRows(reportData) {
  const answers = Array.isArray(reportData?.answers) ? reportData.answers : [];
  const questions = getPersonalityQuestionsForAnswerCount(answers.length);
  if (answers.length === 0 || questions.length !== answers.length) return { facets: {}, reliability: null };
  const raw = computeBig5FacetScores(questions, answers);
  const facets = {};
  Object.entries(raw).forEach(([domain, values]) => {
    facets[domain] = Object.entries(values).map(([key, value]) => {
      const aligned = domain === 'neuroticism' ? 6 - value : value;
      const score = Math.round(((aligned - 1) / 4) * 100);
      return { key, name: FACET_META[key]?.[0] || key, description: FACET_META[key]?.[1] || '', score, band: scoreBand(score) };
    });
  });
  return { facets, reliability: computeReliabilityReport(answers, questions) };
}

export function buildPersonalityTeacherReportModel(reportData, testDate) {
  const { facets, reliability } = facetRows(reportData);
  const domains = PERSONALITY_DOMAINS.map((domain) => {
    const score = toReportScore(domain.key, reportData?.scores?.[domain.key]);
    const domainFacets = facets[domain.key] || [];
    const guidance = DOMAIN_GUIDANCE[domain.key][guidanceLevel(score)];
    return {
      ...domain,
      score,
      band: scoreBand(score),
      facets: domainFacets,
      reading: guidance[0],
      observation: guidance[1],
      support: guidance[2],
      facetPattern: facetPattern(domainFacets),
    };
  });
  return {
    student: reportData?.studentInfo || {},
    personalityResultId: reportData?.personalityResultId,
    testDate: testDate || '확인되지 않음',
    analysisDate: reportData?.generatedAt || reportData?.timestamp,
    domains,
    profileHighlights: profileHighlights(domains),
    reliability,
    ai: reportData?.aiAnalysis || {},
    hasFacets: domains.some((domain) => domain.facets.length > 0),
  };
}
