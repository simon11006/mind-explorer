// AI가 쓴 글이 토큰 한도에 걸려 문장 중간에서 끊긴 채 저장된 경우를 화면에서 다듬는다.
// 성격돋보기 결과지에서 실제로 두 가지 모양이 있었다(운영 데이터 확인, 2026-09-30):
//  - 긴 글의 끝만 잘림: "…중요한 일을 놓치지"  → 마지막 완결 문장까지만 보여 준다.
//  - 거의 다 잘림: "권하진 학생은 아주 활", "권하진 학생의 성격 분석입니다."(머리말만 남음)
//    → 쓸 수 없으니 null(호출부가 기본 문구로 대체).

const SENTENCE_END = /[.!?。…~)\]"'”’»%]$|\p{Extended_Pictographic}$/u;
const MIN_USABLE_LENGTH = 40;

export function trimToLastCompleteSentence(text) {
  if (typeof text !== 'string') return text;
  const trimmed = text.trim();
  if (trimmed.length < MIN_USABLE_LENGTH) return null;
  if (SENTENCE_END.test(trimmed)) return text;
  const lastEnd = Math.max(...['.', '!', '?', '。'].map((c) => trimmed.lastIndexOf(c)));
  if (lastEnd < 0) return trimmed.length >= MIN_USABLE_LENGTH * 3 ? trimmed : null;
  const kept = trimmed.slice(0, lastEnd + 1).trim();
  return kept.length >= MIN_USABLE_LENGTH ? kept : null;
}

// 성격돋보기 aiResults의 글 필드마다 적용한다. 쓸 수 없는 필드는 fallbacks(점수로 만든 설명)로
// 채우고, 그것도 없으면 지워서 화면의 기본 문구가 나오게 한다.
export function repairPersonalityAiResults(aiResults, fallbacks = {}) {
  if (!aiResults || typeof aiResults !== 'object') return aiResults;
  const out = { ...aiResults };
  ['comprehensiveAnalysis', 'friendAdvice'].forEach((key) => {
    if (typeof out[key] !== 'string') return;
    const fixed = trimToLastCompleteSentence(out[key]);
    if (fixed) out[key] = fixed; else if (fallbacks[key]) out[key] = fallbacks[key]; else delete out[key];
  });
  // 추천 활동은 [제목N]/[설명N] 카드로 그려져, 잘린 채 다듬으면 반쪽 카드가 남는다 → 통째로 기본 문구.
  if (typeof out.recommendations === 'string' && trimToLastCompleteSentence(out.recommendations) !== out.recommendations) {
    delete out.recommendations;
  }
  if (out.traitDescriptions && typeof out.traitDescriptions === 'object') {
    const traits = {};
    Object.entries(out.traitDescriptions).forEach(([trait, value]) => {
      const fixed = typeof value === 'string' ? trimToLastCompleteSentence(value) : value;
      if (fixed) traits[trait] = fixed;
      else if (fallbacks.traitDescriptions?.[trait]) traits[trait] = fallbacks.traitDescriptions[trait];
    });
    out.traitDescriptions = traits;
  }
  return out;
}
