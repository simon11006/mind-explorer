/*
 * 그림검사 종합 해석 (Gemini 비전). 제출 시 그림 + 문답을 보고 교사 참고용 해석을 만든다.
 * drawing-test 팩토리의 analysisProvider로 쓰이며, 결과는 문서 analysis 필드에 저장된다.
 *
 * ⚠️ 해석 프롬프트는 초등 심리검사용 초안 — 전문가 검토 권장.
 * 순수 함수(buildAnalysisPrompt/parseAnalysis)는 테스트. Gemini 호출은 ai-questions.js와 동일 패턴.
 */
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const FALLBACK_KEY = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';

/** 순수: 종합 해석 프롬프트. responses=[{question,answer}], guidance=검사별 해석 관점(문자열). */
export function buildAnalysisPrompt(testTitle, responses = [], guidance = '') {
  const qa = responses
    .map((r, i) => `${i + 1}. ${r.question}\n   답변: ${r.answer && r.answer.trim() ? r.answer.trim() : '(응답 없음)'}`)
    .join('\n');
  return [
    `너는 초등학생 그림 투사검사 "${testTitle}"를 돕는 보조자야.`,
    '학생이 그린 그림과 아래 문답을 함께 보고, 담임선생님이 참고할 수 있는 따뜻한 종합 해석을 만들어줘.',
    guidance ? `해석 관점: ${guidance}` : '',
    '',
    '주의:',
    '- 단정하거나 진단하지 말고 "~로 보입니다", "~일 수 있습니다" 같은 가능성 언어를 써.',
    '- 그림에 실제로 보이는 것과 학생의 답변에 근거해서만 적어. 없는 것을 지어내지 마.',
    '- 초등학생 발달 수준을 고려해 관대하고 따뜻하게.',
    '- 출력은 JSON 객체 하나로만(설명·마크다운 없이):',
    '  {"summary":"두세 문장 요약","level":"높음|보통|낮음","observations":["관찰1","관찰2"],"suggestion":"담임 지원 제안 한두 문장"}',
    '  (level = 관심·지원이 필요한 정도)',
    '',
    '문답:',
    qa || '(문답 없음)',
  ].filter((l) => l !== '').join('\n');
}

/** 순수: Gemini 응답에서 분석 JSON 추출. 실패 시 null. */
export function parseAnalysis(responseText) {
  if (!responseText || typeof responseText !== 'string') return null;
  let text = responseText.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const objMatch = text.match(/\{[\s\S]*\}/);
  if (!objMatch) return null;
  let obj;
  try { obj = JSON.parse(objMatch[0]); } catch { return null; }
  if (!obj || typeof obj !== 'object') return null;
  const arr = Array.isArray(obj.observations)
    ? obj.observations.map((s) => String(s).trim()).filter(Boolean)
    : [];
  return {
    summary: typeof obj.summary === 'string' ? obj.summary.trim() : '',
    level: ['높음', '보통', '낮음'].includes(obj.level) ? obj.level : '',
    observations: arr,
    suggestion: typeof obj.suggestion === 'string' ? obj.suggestion.trim() : '',
  };
}

/**
 * analysisProvider로 등록되는 비동기 생성기.
 * @param {string} drawingDataUrl
 * @param {{question:string,answer:string}[]} responses
 * @param {{testTitle:string, guidance?:string}} opts
 * @returns {Promise<object|null>}  실패/키없음 시 null
 */
export async function generateAnalysis(drawingDataUrl, responses, opts = {}) {
  const { testTitle = '그림검사', guidance = '' } = opts;
  try {
    if (typeof drawingDataUrl !== 'string' || drawingDataUrl.indexOf(',') < 0) return null;
    const base64 = drawingDataUrl.split(',')[1];
    if (!base64) return null;

    let apiKey = '';
    try { apiKey = (window.getActiveApiKey && (await window.getActiveApiKey())) || ''; } catch { apiKey = ''; }
    if (!apiKey || !apiKey.trim()) apiKey = (window.AppState && window.AppState.apiKey) || FALLBACK_KEY;
    if (!apiKey) return null;

    const body = {
      contents: [{
        parts: [
          { text: buildAnalysisPrompt(testTitle, responses, guidance) },
          { inline_data: { mime_type: 'image/png', data: base64 } },
        ],
      }],
      generationConfig: { maxOutputTokens: 800, temperature: 0.5, thinkingConfig: { thinkingBudget: 0 } },
    };

    const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) { console.warn('AI 분석 API 오류:', res.status); return null; }
    const data = await res.json();
    const text = data && data.candidates && data.candidates[0]
      && data.candidates[0].content && data.candidates[0].content.parts
      && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
    return parseAnalysis(text || '');
  } catch (e) {
    console.warn('AI 분석 실패:', e);
    return null;
  }
}
