// 교우관계 스타일(10가지) 규칙 기반 판정.
//
// 2026-09-30 이전 판정은 사실상 고장이었다(운영 데이터 443건 확인):
//  - AI가 선택 목록(JSON)만 보고 기준 없이 골랐다 → 반마다 한두 유형으로 쏠림.
//  - AI 실패 시 쓰는 규칙(analyzeRelationshipStyle)은 지금 문항에 없는 'creative'/'kind'
//    문항과, 문항당 최대 2~3명인데 '4명 이상' 같은 닿을 수 없는 기준을 썼고 'none'도
//    선택으로 셌다 → 거의 항상 따뜻한친구형(152건).
//  - 그 규칙 함수가 ESM 이전 뒤 window에 걸리지 않아, 최근엔 무조건 균형잡힌조화자형.
//
// 새 판정은 두 가지 근거를 쓴다.
//  1) 성격돋보기 5요인 점수(있을 때) — 스타일 이름이 말하는 '나의 친구 관계 방식'과
//     가장 직접 연결되는 자기보고 자료.
//  2) 교우관계 검사에서 고른 친구의 폭 — 여러 문항에서 서로 다른 친구를 두루 골랐는지
//     (넓은 관계), 같은 친구를 거듭 골랐는지(깊은 관계), 선택을 많이 비웠는지(아직 탐색 중).
// 받은 지목(인기도)은 쓰지 않는다: 제출 순서에 따라 값이 달라지고, 학생 본인에게
// 보여 주는 스타일이 또래 평가로 정해지면 안 되기 때문이다.
//
// 점수가 어느 한쪽으로 뚜렷하지 않으면 균형잡힌조화자형이다(말 그대로 고른 모습).

export const POSITIVE_QUESTION_IDS = ['study', 'play', 'support', 'leader', 'trust'];

// 운영 데이터(성격돋보기 186건, 2025-09~2026-09)의 평균. 초등학생 응답은 전반적으로
// 높게 나오므로 척도 중앙값(3) 대신 실제 평균을 기준으로 '두드러짐'을 잰다.
const TRAIT_NORMS = {
  extraversion: 3.5,
  agreeableness: 3.7,
  conscientiousness: 3.75,
  neuroticism: 3.0,
  openness: 3.8,
};
const TRAIT_SPREAD = 0.7;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function friendId(entry) {
  if (!entry) return null;
  const id = typeof entry === 'string' ? entry : (entry.id || entry.name);
  return id && id !== 'none' ? String(id) : null;
}

export function summarizeChoices(choices = {}) {
  let picks = 0;
  const distinct = new Set();
  POSITIVE_QUESTION_IDS.forEach((qid) => {
    const list = Array.isArray(choices?.[qid]) ? choices[qid] : [];
    list.forEach((entry) => {
      const id = friendId(entry);
      if (!id) return;
      picks += 1;
      distinct.add(id);
    });
  });
  return { picks, distinct: distinct.size };
}

function traitZ(scores) {
  if (!scores) return null;
  const keys = Object.keys(TRAIT_NORMS);
  if (!keys.every((k) => Number.isFinite(Number(scores[k])))) return null;
  const z = {};
  keys.forEach((k) => { z[k] = clamp((Number(scores[k]) - TRAIT_NORMS[k]) / TRAIT_SPREAD, -2, 2); });
  return {
    E: z.extraversion,
    A: z.agreeableness,
    C: z.conscientiousness,
    S: -z.neuroticism, // 정서 안정(차분함)
    O: z.openness,
  };
}

const TRAIT_LABEL = { E: '활발함', A: '다정함', C: '계획성', S: '차분함', O: '새로운 것 좋아함' };

// 스타일별 가중치. 이름과 설명(relationship-style-analysis.js)에 맞춰 정했다.
const TRAIT_WEIGHTS = {
  bridge_builder: { E: 0.7, A: 0.7 },
  cheerful_companion: { E: 1.1, O: 0.3, C: -0.3 },
  active_explorer: { E: 0.8, O: 0.9 },
  creative_leader: { O: 0.8, C: 0.6, E: 0.4 },
  reliable_supporter: { C: 0.9, A: 0.5, S: 0.4 },
  caring_angel: { A: 1.2, E: -0.3 },
  warm_friend: { A: 0.7, E: -0.4 },
  quiet_sage: { E: -0.9, O: 0.5, C: 0.4 },
  growing_sprout: { E: -0.5, S: -0.7 },
  balanced_harmonizer: {},
};

// 이 값보다 낮으면 어느 스타일도 뚜렷하지 않다고 보고 균형잡힌조화자형으로 둔다.
const DISTINCT_THRESHOLD = 0.9;

export function classifyRelationshipStyle({ choices, personalityScores } = {}) {
  const { picks, distinct } = summarizeChoices(choices);
  const z = traitZ(personalityScores);

  // 관계 폭 신호 — 선택이 충분할 때만 넓다/깊다를 말할 수 있다.
  const enoughPicks = picks >= 6;
  let wide = 0;
  let deep = 0;
  if (enoughPicks) {
    if (distinct >= 8) wide = 1.5;
    else if (distinct >= 7) wide = 1.0;
    else if (distinct >= 6) wide = 0.5;
    if (distinct <= 2) deep = 1.5;
    else if (distinct <= 3) deep = 1.0;
  }
  const tentative = picks <= 3 ? 1.5 : picks <= 5 ? 0.8 : 0;

  const scores = {};
  Object.entries(TRAIT_WEIGHTS).forEach(([style, weights]) => {
    let s = 0;
    if (z) Object.entries(weights).forEach(([t, w]) => { s += w * z[t]; });
    scores[style] = s;
  });
  scores.bridge_builder += wide;
  scores.warm_friend += deep;
  scores.growing_sprout += tentative;
  scores.balanced_harmonizer = -Infinity;

  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [topStyle, topScore] = ranked[0];
  const style = topScore >= DISTINCT_THRESHOLD ? topStyle : 'balanced_harmonizer';

  return { style, reasons: describeReasons({ style, z, picks, distinct, wide, deep, tentative }) };
}

function describeReasons({ style, z, picks, distinct, wide, deep, tentative }) {
  const reasons = [];
  if (z) {
    const high = Object.entries(z).filter(([, v]) => v >= 0.7).sort((a, b) => b[1] - a[1]).map(([t]) => TRAIT_LABEL[t]);
    const low = Object.entries(z).filter(([, v]) => v <= -0.7).sort((a, b) => a[1] - b[1]).map(([t]) => TRAIT_LABEL[t]);
    if (high.length) reasons.push(`성격돋보기에서 두드러진 점: ${high.join(', ')}`);
    if (low.length) reasons.push(`성격돋보기에서 낮은 편: ${low.join(', ')}`);
    if (!high.length && !low.length) reasons.push('성격돋보기 5요인이 고르게 나타남');
  } else {
    reasons.push('성격돋보기 결과가 없어 친구 선택만으로 판정');
  }
  if (wide > 0) reasons.push(`여러 문항에서 서로 다른 친구 ${distinct}명을 두루 고름`);
  else if (deep > 0) reasons.push(`같은 친구 ${distinct}명을 여러 문항에서 거듭 고름`);
  if (tentative > 0) reasons.push(picks === 0 ? '고른 친구가 없음' : `고른 친구가 ${picks}명뿐임`);
  if (style === 'balanced_harmonizer') reasons.push('어느 한 스타일로 뚜렷하게 치우치지 않음');
  return reasons;
}

// 성격돋보기 결과 문서는 저장 시기에 따라 점수 위치가 다르다(scores / aiResults.big5Scores / aiResults.scores).
export function extractBig5Scores(personalityResult) {
  if (!personalityResult) return null;
  const candidates = [personalityResult.scores, personalityResult.aiResults?.big5Scores, personalityResult.aiResults?.scores];
  return candidates.find((c) => c && Number.isFinite(Number(c.extraversion))) || null;
}

const PROMPT_SUFFIX = {
  ko: (key, name, reasons) => `

⚠️ 관계 스타일은 이미 정해졌습니다 ⚠️
규칙 기반 판정 결과 이 학생의 관계 스타일은 "${key}"(${name})입니다.
판정 근거: ${reasons.join(' / ')}
relationshipStyle에는 반드시 "${key}"를, character에는 "${name}"을 쓰고, 모든 내용을 이 스타일과 위 근거에 맞춰 작성하세요.`,
  en: (key, name, reasons) => `

⚠️ The relationship style is already decided ⚠️
A rule-based assessment classified this student as "${key}" (${name}).
Basis: ${reasons.join(' / ')}
Use exactly "${key}" for relationshipStyle and write every field to fit this style and basis.`,
  th: (key, name, reasons) => `

⚠️ รูปแบบความสัมพันธ์ถูกกำหนดแล้ว ⚠️
ผลการประเมินตามเกณฑ์คือ "${key}" (${name})
เหตุผล: ${reasons.join(' / ')}
ใช้ "${key}" ในฟิลด์ relationshipStyle เท่านั้น และเขียนทุกฟิลด์ให้สอดคล้องกับรูปแบบนี้`,
};

// AI 프롬프트 끝에 붙여, AI가 스타일을 제멋대로 고르지 않고 판정된 스타일로 글만 쓰게 한다.
export function buildDecidedStylePromptSuffix(decided, styleName, language = 'ko') {
  const build = PROMPT_SUFFIX[language] || PROMPT_SUFFIX.ko;
  return build(decided.style, styleName, decided.reasons);
}

// AI가 지시를 어기고 다른 스타일을 골랐다면 글 전체가 다른 스타일 이야기이므로,
// 판정된 스타일의 기본 결과를 쓴다. 판정 근거는 교사가 볼 수 있게 함께 저장한다.
export function reconcileWithDecidedStyle(result, decided, buildDefault) {
  const base = result && result.relationshipStyle === decided.style ? result : buildDefault(decided.style);
  return { ...base, relationshipStyle: decided.style, styleBasis: decided.reasons };
}
