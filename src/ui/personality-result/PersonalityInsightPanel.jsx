import React from 'react';
import {
  computeBig5FacetScores, computeReliabilityReport,
} from '../../data/personality-scoring.js';
import './personality-insight.css';

const tt = (key, fallback) => {
  const value = typeof window !== 'undefined' && typeof window.t === 'function' ? window.t(key) : null;
  return (typeof value === 'string' && value) || fallback;
};

const DOMAIN_META = [
  { key: 'extraversion', emoji: '⚡', nameKey: 'personality.traits.extraversion', nameKo: '외향성' },
  { key: 'agreeableness', emoji: '💛', nameKey: 'personality.traits.agreeableness', nameKo: '친화성' },
  { key: 'conscientiousness', emoji: '📘', nameKey: 'personality.traits.conscientiousness', nameKo: '성실성' },
  { key: 'neuroticism', emoji: '🌊', nameKey: 'personality.traits.neuroticism', nameKo: '정서성' },
  { key: 'openness', emoji: '🚀', nameKey: 'personality.traits.openness', nameKo: '개방성' },
];

const FACET_FALLBACKS = {
  sociability: { name: '사교성', high: '친구들과 어울리며 힘을 얻는 모습이 커요' },
  assertiveness: { name: '자기주장', high: '자기 생각을 또렷하게 말할 줄 알아요' },
  energy: { name: '활력', high: '에너지가 넘치고 활동을 즐겨요' },
  compassion: { name: '연민(공감)', high: '친구의 마음을 잘 알아차리고 도와줘요' },
  respectfulness: { name: '공손·화합', high: '예의 바르고 다툼을 잘 풀어가요' },
  trust: { name: '신뢰', high: '사람을 믿는 따뜻한 마음이 있어요' },
  organization: { name: '정리정돈', high: '물건과 할 일을 잘 정리해요' },
  productiveness: { name: '과제수행', high: '할 일을 미루지 않고 끝까지 해내요' },
  responsibility: { name: '책임감', high: '맡은 일과 약속을 잘 지켜요' },
  anxiety: { name: '불안', high: '걱정을 자주 느끼는 편이에요' },
  depression: { name: '침울', high: '마음이 가라앉는 날이 있는 편이에요' },
  volatility: { name: '감정기복', high: '기분 변화를 크게 느끼는 편이에요' },
  curiosity: { name: '지적 호기심', high: '궁금한 것을 스스로 파고들어요' },
  aesthetics: { name: '심미성', high: '아름다운 것에 마음이 움직여요' },
  imagination: { name: '창의적 상상', high: '새로운 것을 상상하고 만들어내요' },
};

const REASON_FALLBACKS = {
  straightline: '같은 답을 연속으로 아주 많이 골랐어요',
  midrate: "'보통이다'를 매우 많이 골랐어요",
  extreme: '양 끝의 답만 주로 골랐어요',
  acquiescence: '문항 내용과 상관없이 한쪽으로 치우친 답이 많아요',
  inconsistent: '서로 반대되는 문항에 비슷한 답을 했어요',
  missing: '답하지 않은 문항이 있어요',
};

const GRADE_META = {
  high: {
    emoji: '✅',
    labelKey: 'personality.insight.reliabilityHigh',
    labelKo: '믿을 수 있는 결과예요',
    descKey: 'personality.insight.reliabilityHighDesc',
    descKo: '문항마다 내용을 잘 읽고 일관되게 답했어요. 결과를 믿고 활용해도 좋아요.',
  },
  medium: {
    emoji: '🤔',
    labelKey: 'personality.insight.reliabilityMedium',
    labelKo: '참고해서 보면 좋아요',
    descKey: 'personality.insight.reliabilityMediumDesc',
    descKo: '응답 습관 때문에 결과가 실제 모습과 조금 다를 수 있어요. 아래 이유를 확인해 보세요.',
  },
  low: {
    emoji: '🔁',
    labelKey: 'personality.insight.reliabilityLow',
    labelKo: '다시 검사해 보는 게 좋아요',
    descKey: 'personality.insight.reliabilityLowDesc',
    descKo: '응답 패턴을 보면 이번 결과는 실제 성격과 다를 수 있어요. 마음이 편할 때 천천히 다시 해보세요.',
  },
};

const facetName = (facet) => tt(`personality.insight.facets.${facet}.name`, FACET_FALLBACKS[facet]?.name || facet);
const facetHighDesc = (facet) => tt(`personality.insight.facets.${facet}.high`, FACET_FALLBACKS[facet]?.high || '');

function levelOf(score) {
  if (score >= 3.5) return 'high';
  if (score <= 2.5) return 'low';
  return 'mid';
}

const LEVEL_FALLBACKS = { high: '높음', mid: '보통', low: '낮음' };

function FacetRow({ facet, score }) {
  const percent = Math.round(((score - 1) / 4) * 100);
  const level = levelOf(score);
  return (
    <div className="pi-facet-row">
      <span className="pi-facet-name">{facetName(facet)}</span>
      <div className="pi-facet-bar">
        <div className={`pi-facet-fill pi-facet-fill--${level}`} style={{ width: `${percent}%` }} />
      </div>
      <span className={`pi-facet-level pi-facet-level--${level}`}>
        {tt(`personality.insight.level.${level}`, LEVEL_FALLBACKS[level])}
      </span>
    </div>
  );
}

// 성격돋보기 결과 화면에 React로 삽입되는 "더 자세히 보기" 패널.
// ① 응답 신뢰도(이 결과를 얼마나 믿을 수 있는지 + 이유)
// ② 하위요인 프로파일(요인별 3개 facet 막대) + 대표 강점 TOP 3
// 채점·판정은 personality-scoring.js의 순수 함수만 사용한다.
export function PersonalityInsightPanel({ answers, questions }) {
  const reliability = computeReliabilityReport(answers, questions);
  const facetScores = computeBig5FacetScores(questions, answers);
  const hasFacets = Object.keys(facetScores).length > 0;
  const grade = GRADE_META[reliability.grade];

  // 대표 강점: 정서성(높을수록 부정 정서) 하위요인은 제외하고 3.5 이상 상위 3개.
  const strengths = hasFacets
    ? Object.entries(facetScores)
      .filter(([dimension]) => dimension !== 'neuroticism')
      .flatMap(([, facets]) => Object.entries(facets))
      .filter(([, score]) => score >= 3.5)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
    : [];

  return (
    <div className="personality-insight-panel">
      {hasFacets && (
        <section className="pi-section pi-facet-section">
          <h3>🔬 {tt('personality.insight.facetTitle', '성격을 더 자세히 들여다보면')}</h3>
          {strengths.length > 0 && (
            <div className="pi-strengths">
              <span className="pi-strengths-title">
                🌟 {tt('personality.insight.strengthsTitle', '가장 두드러진 모습')}
              </span>
              <ul>
                {strengths.map(([facet]) => (
                  <li key={facet}>
                    <strong>{facetName(facet)}</strong> — {facetHighDesc(facet)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="pi-facet-grid">
            {DOMAIN_META.filter(({ key }) => facetScores[key]).map(({ key, emoji, nameKey, nameKo }) => (
              <div className="pi-facet-domain" key={key}>
                <h4>{emoji} {tt(nameKey, nameKo)}</h4>
                {Object.entries(facetScores[key]).map(([facet, score]) => (
                  <FacetRow key={facet} facet={facet} score={score} />
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className={`pi-section pi-reliability pi-reliability--${reliability.grade}`}>
        <h3>🧪 {tt('personality.insight.reliabilityTitle', '이 결과, 얼마나 믿을 수 있을까요?')}</h3>
        <div className="pi-reliability-verdict">
          <span className="pi-reliability-emoji">{grade.emoji}</span>
          <div>
            <strong className="pi-reliability-label">{tt(grade.labelKey, grade.labelKo)}</strong>
            <p className="pi-reliability-desc">{tt(grade.descKey, grade.descKo)}</p>
          </div>
        </div>
        {reliability.reasons.length > 0 && (
          <ul className="pi-reliability-reasons">
            {reliability.reasons.map((code) => (
              <li key={code}>{tt(`personality.insight.reasons.${code}`, REASON_FALLBACKS[code] || code)}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
