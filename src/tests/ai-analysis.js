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
    `너는 초등학생 그림 투사검사 "${testTitle}" 전문 보조자야.`,
    '학생이 그린 그림과 아래 문답을 함께 살펴보고, 담임선생님이 학생을 이해하고 돕는 데 쓸 교육적 해석을 만들어줘.',
    guidance ? `해석 관점: ${guidance}` : '',
    '',
    '해석 원칙:',
    '- 병리화·단정·진단하지 말고 "~처럼 보입니다", "~를 경험하고 있을 수 있습니다" 같은 가능성 언어로.',
    '- 그림과 답변에 실제로 보이는 것에만 근거해. 없는 것을 상상해 추가하지 마.',
    '- 초등학생 그림 표현의 개인차·발달 특성을 감안해 관대하게 해석.',
    '- level(지원 필요도)은 그림 솜씨나 응답 길이가 아닌 학생의 심리적 불편함·도움 필요도로만 판단.',
    '',
    '출력은 JSON 객체 하나로만(설명·마크다운 없이):',
    '{"summary":"학생 현재 상태 요약(두세 문장)","level":"높음|보통|낮음","observations":["그림/답변에서 관찰된 구체적 특징 2~4가지"],"suggestion":"담임선생님이 취할 수 있는 관심·지원 방법(한두 문장)"}',
    '(level 기준: 높음=즉각적 관심·상담 연계 검토 필요, 보통=지속 관찰 권장, 낮음=건강한 표현)',
    '',
    '학생 문답:',
    qa || '(문답 없음)',
  ].filter(Boolean).join('\n');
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
