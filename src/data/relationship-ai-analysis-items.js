// 교우관계 'AI 기반 종합 분석'의 강점/주의 항목 정리.
//
// 프롬프트가 항목마다 "관찰 근거와 지도 방안을 포함"하라고 하자, AI가 문자열 대신
// { "관찰근거": "...", "교사행동": "..." } 같은 객체로 답하는 일이 생겼다. 화면은 문자열을
// 기대하므로 "[object Object]"가 그대로 찍혔고, 그 HTML이 저장돼 다음에 열 때도 그대로 나왔다
// (2026-10-03 처인초 4-1 확인). 객체로 와도 안의 글을 꺼내 한 문장으로 잇는다.

function collectText(value, out) {
  if (value == null) return;
  if (typeof value === 'string') {
    const text = value.replace(/\s+/g, ' ').trim();
    if (text) out.push(text);
    return;
  }
  if (typeof value === 'number') {
    out.push(String(value));
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectText(item, out));
    return;
  }
  if (typeof value === 'object') {
    Object.values(value).forEach((item) => collectText(item, out));
  }
}

export function analysisItemToText(item) {
  const parts = [];
  collectText(item, parts);
  // 문장 끝 부호가 없는 조각은 마침표로 닫아, 이어 붙였을 때 한 덩어리로 읽히지 않게 한다.
  return parts.map((p) => (/[.!?。)\]"']$/.test(p) ? p : `${p}.`)).join(' ');
}

export function normalizeAnalysisItems(list) {
  if (!Array.isArray(list)) return [];
  return list.map(analysisItemToText).filter(Boolean);
}

// 예전에 깨진 채 저장된 결과인지. 그렇다면 다시 생성해야 한다.
export function isBrokenSavedAnalysisHtml(html) {
  return typeof html === 'string' && html.includes('[object Object]');
}
