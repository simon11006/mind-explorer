/*
 * 교사용 교우관계 보고서 (Gemini). 저장된 교우관계 검사 데이터(스타일·선택친구·분석·성격연계)를
 * 바탕으로 담임이 읽을 "하나의 완전한 보고서"를 생성한다.
 *
 * 순수 함수(summarizeRelationshipData/buildRelationshipReportPrompt/parseRelationshipReport)는 테스트.
 * Gemini 호출은 ai-analysis.js와 동일 패턴(키 없음/실패 시 null → 호출부가 graceful 처리).
 * ⚠️ 프롬프트는 초등 교우관계용 초안 — 전문가 검토 권장.
 */
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const FALLBACK_KEY = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';

// avoidReasons 같은 메타 키(친구 목록이 아님)는 선택 집계에서 제외
function isMetaChoiceKey(key) {
  return /reasons?$/i.test(key);
}

function friendToken(entry) {
  if (entry == null) return '';
  if (typeof entry === 'object') return String(entry.name || entry.id || '').trim();
  return String(entry).trim();
}

/**
 * 순수: 저장된 교우관계 문서를 보고서 입력 facts로 요약(방어적).
 * @param {Object} student  {number, name}
 * @param {Object} rel      relationshipResults 문서
 * @param {Object} [roster] {번호/ID: 이름} — 친구 토큰을 이름으로 해석(있으면)
 */
export function summarizeRelationshipData(student, rel = {}, roster = null) {
  const name = (student && student.name) || rel.name || '';
  const number = (student && student.number) != null ? student.number : rel.studentNumber;

  const resolve = (tok) => {
    if (!tok) return '';
    if (roster && Object.prototype.hasOwnProperty.call(roster, tok)) return roster[tok];
    return tok;
  };

  const byCategory = {};
  const selectedAll = new Set();
  let avoidReasons = {};
  const choices = rel.choices && typeof rel.choices === 'object' ? rel.choices : {};
  for (const [key, val] of Object.entries(choices)) {
    if (isMetaChoiceKey(key)) {
      if (val && typeof val === 'object') avoidReasons = val;
      continue;
    }
    if (!Array.isArray(val)) continue;
    const tokens = val.map(friendToken).filter((t) => t && t !== 'none');
    if (tokens.length === 0) continue;
    byCategory[key] = tokens.map(resolve);
    tokens.forEach((t) => selectedAll.add(resolve(t)));
  }

  const avoid = Object.entries(avoidReasons)
    .map(([tok, reason]) => ({ friend: resolve(tok), reason: String(reason || '').trim() }))
    .filter((a) => a.friend);

  let analysisText = '';
  if (typeof rel.analysis === 'string') analysisText = rel.analysis.trim();
  else if (rel.analysis && typeof rel.analysis === 'object') {
    analysisText = String(rel.analysis.summary || rel.analysis.text || '').trim();
  }

  return {
    name,
    number,
    styleKey: rel.relationshipStyle || '',
    selectedFriends: [...selectedAll],
    selectionsByCategory: byCategory,
    avoid,
    hasPersonalityLink: !!(rel.personalityLinked || rel.personalityResult),
    analysisText,
  };
}

/** 순수: 보고서 생성 프롬프트. styleName=스타일 한글명(있으면). */
export function buildRelationshipReportPrompt(facts = {}, styleName = '') {
  const lines = [];
  lines.push(`학생: ${facts.name || '이름미상'}${facts.number != null ? ` (${facts.number}번)` : ''}`);
  if (facts.styleKey) lines.push(`교우관계 스타일: ${styleName || facts.styleKey}`);
  const cats = facts.selectionsByCategory || {};
  const catLines = Object.entries(cats).map(([cat, friends]) => `- ${cat}: ${friends.join(', ')}`);
  if (catLines.length) lines.push('선택한 친구(영역별):\n' + catLines.join('\n'));
  if (Array.isArray(facts.avoid) && facts.avoid.length) {
    lines.push('함께 하기 어려운 친구:\n' + facts.avoid.map((a) => `- ${a.friend}${a.reason ? ` (이유: ${a.reason})` : ''}`).join('\n'));
  }
  if (facts.hasPersonalityLink) lines.push('성격검사 결과와 연계되어 있음.');
  if (facts.analysisText) lines.push(`기존 분석 메모: ${facts.analysisText}`);

  return [
    '너는 초등학교 담임교사를 돕는 교우관계 분석 보조자야.',
    '아래 한 학생의 교우관계 검사 데이터를 바탕으로, 담임이 그대로 읽을 수 있는 "하나의 완전한 교사용 보고서"를 작성해줘.',
    '',
    '주의:',
    '- 단정/진단 금지. "~로 보입니다", "~일 수 있습니다" 같은 가능성 언어를 사용.',
    '- 주어진 데이터에 근거해서만 작성하고, 없는 사실을 지어내지 마.',
    '- 초등학생 발달 수준을 고려해 따뜻하고 존중하는 어조로.',
    '- 낙인 표현(예: "문제아", "왕따") 금지. 고립 위험은 조심스럽게 표현.',
    '- 출력은 JSON 객체 하나로만(설명/마크다운 없이):',
    '  {"headline":"한 줄 요약","sections":[{"title":"관계 양상","body":"..."},{"title":"강점","body":"..."},{"title":"유의점","body":"..."},{"title":"담임 지원 제언","body":"..."}]}',
    '- 각 body는 2~4문장. 4개 섹션 제목은 위 그대로 사용.',
    '',
    '학생 데이터:',
    lines.join('\n'),
  ].join('\n');
}

/** 순수: Gemini 응답에서 보고서 JSON 추출. 실패 시 null. */
export function parseRelationshipReport(responseText) {
  if (!responseText || typeof responseText !== 'string') return null;
  let text = responseText.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const objMatch = text.match(/\{[\s\S]*\}/);
  if (!objMatch) return null;
  let obj;
  try { obj = JSON.parse(objMatch[0]); } catch { return null; }
  if (!obj || typeof obj !== 'object') return null;
  const sections = Array.isArray(obj.sections)
    ? obj.sections
        .map((s) => ({
          title: s && typeof s.title === 'string' ? s.title.trim() : '',
          body: s && typeof s.body === 'string' ? s.body.trim() : '',
        }))
        .filter((s) => s.title || s.body)
    : [];
  if (sections.length === 0) return null;
  return {
    headline: typeof obj.headline === 'string' ? obj.headline.trim() : '',
    sections,
  };
}

/**
 * 교사용 교우관계 보고서 생성기.
 * @param {Object} facts summarizeRelationshipData 결과
 * @param {{styleName?:string}} [opts]
 * @returns {Promise<object|null>} 실패/키없음 시 null
 */
export async function generateRelationshipReport(facts, opts = {}) {
  try {
    let apiKey = '';
    try { apiKey = (window.getActiveApiKey && (await window.getActiveApiKey())) || ''; } catch { apiKey = ''; }
    if (!apiKey || !apiKey.trim()) apiKey = (window.AppState && window.AppState.apiKey) || FALLBACK_KEY;
    if (!apiKey) return null;

    const body = {
      contents: [{ parts: [{ text: buildRelationshipReportPrompt(facts, opts.styleName || '') }] }],
      generationConfig: { maxOutputTokens: 1200, temperature: 0.5, thinkingConfig: { thinkingBudget: 0 } },
    };

    const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) { console.warn('교우관계 보고서 API 오류:', res.status); return null; }
    const data = await res.json();
    const text = data && data.candidates && data.candidates[0]
      && data.candidates[0].content && data.candidates[0].content.parts
      && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
    return parseRelationshipReport(text || '');
  } catch (e) {
    console.warn('교우관계 보고서 생성 실패:', e);
    return null;
  }
}
