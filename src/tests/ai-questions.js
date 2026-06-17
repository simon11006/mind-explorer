/*
 * 그림 판독 → 추가 질문 생성 (Gemini 비전). drawing-test 팩토리의 extraQuestionProvider로 쓰인다.
 *
 * ⚠️ 프롬프트는 초등 심리검사용 초안 — 학교 현장/전문가 검토 권장.
 * 순수 함수(buildQuestionPrompt/parseAIQuestions)는 테스트하고, Gemini 호출은 teacher/t-htp.js의
 * 비전 호출 패턴을 그대로 따른다(getActiveApiKey + inline_data + candidates[0]...text).
 */

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
// 앱이 HTP 등에서 쓰는 공용 fallback 키와 동일(교사 개인 키 없을 때).
const FALLBACK_KEY = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';

/** 순수: 그림 판독 + 추가 질문 생성 프롬프트. 표준 질문을 알려 겹침을 피하게 한다. */
export function buildQuestionPrompt(testTitle, standardQuestions = [], min = 3, max = 5) {
  const std = standardQuestions.map((q, i) => `${i + 1}. ${q.text}`).join('\n');
  return [
    `너는 초등학생 심리검사 "${testTitle}"를 돕는 다정한 보조 선생님이야.`,
    `학생이 그린 그림을 보고, 그림에 실제로 보이는 것(인물, 표정, 사물, 배경, 위치, 크기, 색 등)에 근거해서`,
    `학생에게 물어볼 따뜻하고 개방형인 후속 질문을 ${min}~${max}개 만들어줘.`,
    '',
    '규칙:',
    '- 아래 "이미 묻는 질문"과 주제가 겹치지 않게, 그림에서 새로 관찰된 구체적인 것에 대해 물어봐.',
    '- 초등학생이 이해하기 쉬운 짧고 친근한 말투로(어려운 단어 금지).',
    '- 그림에 없는 것을 단정하지 말고, 보이는 것이나 학생의 생각·기분을 묻는 개방형 질문으로.',
    '- 진단·평가하는 말투 금지. 호기심 어린 따뜻한 어조로.',
    '- 학생이 대답하기 편하도록 "예/아니오"보다 자유롭게 답할 수 있는 형태로.',
    '- 출력은 질문 문자열만 담은 JSON 배열 하나로만. 설명·마크다운 없이.',
    '  예: ["질문1", "질문2", "질문3"]',
    '',
    '이미 묻는 질문(겹치면 안 됨):',
    std || '(없음)',
  ].join('\n');
}

/** 순수: Gemini 응답 텍스트에서 질문 문자열 배열을 추출(코드펜스/잡텍스트 허용). */
export function parseAIQuestions(responseText) {
  if (!responseText || typeof responseText !== 'string') return [];
  let text = responseText.trim();
  // ```json ... ``` 코드펜스 제거
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  // 첫 번째 JSON 배열만 취함
  const arrMatch = text.match(/\[[\s\S]*\]/);
  if (!arrMatch) return [];
  let arr;
  try {
    arr = JSON.parse(arrMatch[0]);
  } catch {
    return [];
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .map((q) => (typeof q === 'string' ? q : (q && (q.text || q.question)) || ''))
    .map((s) => String(s).trim())
    .filter(Boolean);
}

/**
 * extraQuestionProvider로 등록되는 비동기 생성기.
 * @param {string} drawingDataUrl  'data:image/png;base64,...'
 * @param {{text:string}[]} standardQuestions
 * @param {{testTitle:string, min?:number, max?:number}} opts
 * @returns {Promise<string[]>}  실패/키없음/네트워크오류 시 [] (표준 질문만 진행)
 */
export async function generateExtraQuestions(drawingDataUrl, standardQuestions, opts = {}) {
  const { testTitle = '그림검사', min = 3, max = 5 } = opts;
  try {
    if (typeof drawingDataUrl !== 'string' || drawingDataUrl.indexOf(',') < 0) return [];
    const base64 = drawingDataUrl.split(',')[1];
    if (!base64) return [];

    let apiKey = '';
    try { apiKey = (window.getActiveApiKey && (await window.getActiveApiKey())) || ''; } catch { apiKey = ''; }
    if (!apiKey || !apiKey.trim()) apiKey = (window.AppState && window.AppState.apiKey) || FALLBACK_KEY;
    if (!apiKey) return [];

    const body = {
      contents: [{
        parts: [
          { text: buildQuestionPrompt(testTitle, standardQuestions, min, max) },
          { inline_data: { mime_type: 'image/png', data: base64 } },
        ],
      }],
      generationConfig: { maxOutputTokens: 600, temperature: 0.7, thinkingConfig: { thinkingBudget: 0 } },
    };

    const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      console.warn('AI 질문 생성 API 오류:', res.status);
      return [];
    }
    const data = await res.json();
    const text = data && data.candidates && data.candidates[0]
      && data.candidates[0].content && data.candidates[0].content.parts
      && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
    const questions = parseAIQuestions(text || '');
    return questions.slice(0, max); // 최대 개수로 제한
  } catch (e) {
    console.warn('AI 질문 생성 실패:', e);
    return [];
  }
}
