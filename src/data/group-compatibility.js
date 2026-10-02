// 모둠 궁합 점수(0~100) — 그 모둠 학생들이 교우관계 검사에서 서로를 어떻게 골랐는지로 계산한다.
//
// 모둠 안의 모든 두 명 짝을 하나씩 본다.
//   서로 고른 짝(둘 다 상대를 좋은 친구로 고름)           1.0
//   한쪽만 고른 짝                                        0.75
//   서로 고르지 않은 짝(아직 관계가 없을 뿐, 나쁜 건 아님)  0.5
//   한 명이라도 '같이 놀고 싶지 않은 친구'로 고른 짝        0
// 짝 점수의 평균 × 100이 궁합 점수다. 그래서 서로 모르는 학생끼리 묶으면 50점 근처,
// 친한 짝이 많으면 올라가고, 피하고 싶은 짝이 한 쌍이라도 있으면 크게 내려간다.

const PAIR_SCORE = { mutual: 1, oneWay: 0.75, none: 0.5, avoid: 0 };

// 학급 전체의 선택을 한 번만 정리해 두는 색인. 모둠을 여러 번 바꿔 보며 점수를 다시 낼 때
// (모둠 구성 알고리즘) 매번 links 전체를 훑지 않게 한다.
export function buildLinkIndex(links) {
  const positive = new Set();
  const avoid = new Set();
  (links || []).forEach((link) => {
    const source = String(link?.source);
    const target = String(link?.target);
    if (source === target) return;
    (link.type === 'avoid' ? avoid : positive).add(`${source}>${target}`);
  });
  return { positive, avoid };
}

export function compatibilityFromIndex(memberNumbers, { positive, avoid }) {
  const members = [...new Set((memberNumbers || []).map((n) => String(n)))];
  const counts = { mutual: 0, oneWay: 0, none: 0, avoid: 0 };
  for (let i = 0; i < members.length; i += 1) {
    for (let j = i + 1; j < members.length; j += 1) {
      const a = members[i];
      const b = members[j];
      const ab = positive.has(`${a}>${b}`);
      const ba = positive.has(`${b}>${a}`);
      if (avoid.has(`${a}>${b}`) || avoid.has(`${b}>${a}`)) counts.avoid += 1;
      else if (ab && ba) counts.mutual += 1;
      else if (ab || ba) counts.oneWay += 1;
      else counts.none += 1;
    }
  }

  const totalPairs = counts.mutual + counts.oneWay + counts.none + counts.avoid;
  if (totalPairs === 0) return { score: null, totalPairs: 0, ...counts };
  const sum = Object.entries(counts).reduce((acc, [kind, count]) => acc + PAIR_SCORE[kind] * count, 0);
  return { score: Math.round((sum / totalPairs) * 100), totalPairs, ...counts };
}

export function computeGroupCompatibility(memberNumbers, links) {
  return compatibilityFromIndex(memberNumbers, buildLinkIndex(links));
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
  const parts = [`서로 고른 짝 ${result.mutual}쌍`, `한쪽만 고른 짝 ${result.oneWay}쌍`];
  if (result.avoid > 0) parts.push(`같이 놀고 싶지 않다고 한 짝 ${result.avoid}쌍`);
  return `${parts.join(' · ')} (모둠 안 ${result.totalPairs}쌍 기준)`;
}
