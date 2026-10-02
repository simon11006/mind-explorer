// 모둠 궁합 점수(0~100) = 관계 궁합 × 60% + 성격 궁합 × 40%.
// 관계 궁합과 성격 궁합은 각각 모둠 안의 모든 두 명 짝을 하나씩 보고 짝 점수를 낸 뒤 평균한 값이다.
// 화면에 보이는 관계·성격 점수(반올림한 값)로 그대로 계산하므로 교사가 직접 검산할 수 있다
// (예: 관계 67점 × 0.6 + 성격 71점 × 0.4 = 68.6 → 69점).
//
// [관계 궁합] 그 달 교우관계 검사에서 서로를 어떻게 골랐는가
//   서로 고른 짝(둘 다 상대를 좋은 친구로 고름)           1.0
//   한쪽만 고른 짝                                        0.75
//   서로 고르지 않은 짝(아직 관계가 없을 뿐, 나쁜 건 아님)  0.5
//   한 명이라도 '같이 놀고 싶지 않은 친구'로 고른 짝        0
//
// [성격 궁합] 성격돋보기 5요인(1~5점)으로 본, 함께 활동하기에 잘 맞는 정도
//   다정함(친화성)   두 사람 평균이 높을수록 — 서로 배려해 갈등이 적다            30%
//   차분함(정서안정) 두 사람 평균이 높을수록 — 부딪혀도 빨리 가라앉는다           20%
//   활발함(외향성)   한 명은 활발하고 한 명은 차분할수록 — 말할 기회가 고르게 돈다 20%
//   계획성(성실성)   비슷할수록 — 일하는 방식이 맞는다                           20%
//   새로움(개방성)   비슷할수록 — 관심사가 통한다                               10%
//   성격돋보기 결과가 둘 다 있는 짝만 평균한다. 그런 짝이 하나도 없으면 관계 궁합만으로 점수를 낸다.

const PAIR_SCORE = { mutual: 1, oneWay: 0.75, none: 0.5, avoid: 0 };
export const RELATIONSHIP_WEIGHT = 0.6;
export const PERSONALITY_WEIGHT = 0.4;

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const TRAITS = ['extraversion', 'agreeableness', 'conscientiousness', 'neuroticism', 'openness'];

function validScores(scores) {
  return scores && TRAITS.every((trait) => Number.isFinite(Number(scores[trait]))) ? scores : null;
}

// 두 학생의 성격 궁합(0~1). 점수가 없으면 null.
export function personalityPairScore(a, b) {
  const x = validScores(a);
  const y = validScores(b);
  if (!x || !y) return null;
  const level = (value) => clamp01((Number(value) - 1) / 4); // 1~5 → 0~1
  const kindness = (level(x.agreeableness) + level(y.agreeableness)) / 2;
  const calmness = 1 - (level(x.neuroticism) + level(y.neuroticism)) / 2;
  const energyMix = 1 - clamp01(Math.abs(Number(x.extraversion) + Number(y.extraversion) - 6) / 4);
  const workStyle = 1 - clamp01(Math.abs(Number(x.conscientiousness) - Number(y.conscientiousness)) / 4);
  const interests = 1 - clamp01(Math.abs(Number(x.openness) - Number(y.openness)) / 4);
  return 0.3 * kindness + 0.2 * calmness + 0.2 * energyMix + 0.2 * workStyle + 0.1 * interests;
}

// 학급 전체의 선택(과 성격 점수)을 한 번만 정리해 두는 색인. 모둠을 여러 번 바꿔 보며 점수를
// 다시 낼 때(모둠 구성 알고리즘) 매번 links 전체를 훑지 않게 한다.
// personalityById: { 학생 번호: {extraversion, …} } 또는 Map.
export function buildLinkIndex(links, personalityById = null) {
  const positive = new Set();
  const avoid = new Set();
  (links || []).forEach((link) => {
    const source = String(link?.source);
    const target = String(link?.target);
    if (source === target) return;
    (link.type === 'avoid' ? avoid : positive).add(`${source}>${target}`);
  });
  const personality = new Map();
  const entries = personalityById instanceof Map ? [...personalityById.entries()] : Object.entries(personalityById || {});
  entries.forEach(([id, scores]) => { if (validScores(scores)) personality.set(String(id), scores); });
  return { positive, avoid, personality };
}

export function compatibilityFromIndex(memberNumbers, { positive, avoid, personality = new Map() }) {
  const members = [...new Set((memberNumbers || []).map((n) => String(n)))];
  const counts = { mutual: 0, oneWay: 0, none: 0, avoid: 0 };
  let relationshipSum = 0;
  let personalitySum = 0;
  let personalityPairs = 0;
  for (let i = 0; i < members.length; i += 1) {
    for (let j = i + 1; j < members.length; j += 1) {
      const a = members[i];
      const b = members[j];
      const ab = positive.has(`${a}>${b}`);
      const ba = positive.has(`${b}>${a}`);
      let kind = 'none';
      if (avoid.has(`${a}>${b}`) || avoid.has(`${b}>${a}`)) kind = 'avoid';
      else if (ab && ba) kind = 'mutual';
      else if (ab || ba) kind = 'oneWay';
      counts[kind] += 1;

      const relationship = PAIR_SCORE[kind];
      const fit = personalityPairScore(personality.get(a), personality.get(b));
      relationshipSum += relationship;
      if (fit != null) {
        personalitySum += fit;
        personalityPairs += 1;
      }
    }
  }

  const totalPairs = counts.mutual + counts.oneWay + counts.none + counts.avoid;
  if (totalPairs === 0) {
    return { score: null, exactScore: null, relationshipScore: null, personalityScore: null, totalPairs: 0, personalityPairs: 0, ...counts };
  }
  const relationshipExact = (relationshipSum / totalPairs) * 100;
  const personalityExact = personalityPairs > 0 ? (personalitySum / personalityPairs) * 100 : null;
  const relationshipScore = Math.round(relationshipExact);
  const personalityScore = personalityExact == null ? null : Math.round(personalityExact);
  return {
    // 화면에 보이는 두 점수로 계산한다 → "관계 67 × 60% + 성격 71 × 40% = 69"가 그대로 맞는다.
    score: personalityScore == null
      ? relationshipScore
      : Math.round(RELATIONSHIP_WEIGHT * relationshipScore + PERSONALITY_WEIGHT * personalityScore),
    // 반올림하지 않은 값 — 모둠 배치를 비교할 때(group-balance.js) 미세한 차이까지 본다.
    exactScore: personalityExact == null
      ? relationshipExact
      : RELATIONSHIP_WEIGHT * relationshipExact + PERSONALITY_WEIGHT * personalityExact,
    relationshipScore,
    personalityScore,
    totalPairs,
    personalityPairs,
    ...counts,
  };
}

export function computeGroupCompatibility(memberNumbers, links, personalityById = null) {
  return compatibilityFromIndex(memberNumbers, buildLinkIndex(links, personalityById));
}

// 점수대 — 배지 색과 설명에 쓴다.
export function compatibilityLevel(score) {
  if (score == null) return 'unknown';
  if (score >= 80) return 'high';
  if (score >= 65) return 'good';
  if (score >= 50) return 'fair';
  return 'low';
}

export function describeCompatibility(result) {
  if (!result || result.score == null) return '';
  const pairs = [`서로 고른 짝 ${result.mutual}쌍`, `한쪽만 고른 짝 ${result.oneWay}쌍`];
  if (result.avoid > 0) pairs.push(`같이 놀고 싶지 않다고 한 짝 ${result.avoid}쌍`);
  const detail = `관계: ${pairs.join(' · ')} (모둠 안 ${result.totalPairs}쌍)`;
  if (result.personalityScore == null) {
    return `관계 ${result.relationshipScore}점 (성격돋보기 결과가 없어 관계만으로 계산) · ${detail}`;
  }
  const percent = (weight) => `${Math.round(weight * 100)}%`;
  const partial = result.personalityPairs < result.totalPairs ? ` · 성격: 결과가 있는 ${result.personalityPairs}쌍 기준` : '';
  return `관계 ${result.relationshipScore}점 × ${percent(RELATIONSHIP_WEIGHT)} + 성격 ${result.personalityScore}점 × ${percent(PERSONALITY_WEIGHT)} = ${result.score}점 · ${detail}${partial}`;
}
