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
    return { ...domain, score, band: scoreBand(score), facets: facets[domain.key] || [] };
  });
  return {
    student: reportData?.studentInfo || {},
    personalityResultId: reportData?.personalityResultId,
    testDate: testDate || '확인되지 않음',
    analysisDate: reportData?.generatedAt || reportData?.timestamp,
    domains,
    reliability,
    ai: reportData?.aiAnalysis || {},
    hasFacets: domains.some((domain) => domain.facets.length > 0),
  };
}
