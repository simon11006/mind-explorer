import { AppState } from '../../app/app-classic.js';
import { buildPitrQuestionPrompt, buildPitrStudentAnalysisPrompt } from '../../data/pitr-prompts.js';
import { parsePitrJson, normalizePitrStudentAnalysis } from '../../data/pitr-result-helpers.js';
import { PITR_FALLBACK_AI_QUESTIONS } from '../../data/pitr-analysis.js';
import { resolveActiveApiKey } from '../../data/active-api-key.js';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export async function callPitrGemini(prompt, imageDataUrl, fetchImpl = fetch) {
  const apiKey = await resolveActiveApiKey(AppState);
  if (!apiKey || !prompt || !imageDataUrl) return null;
  try {
    const base64 = imageDataUrl.includes(',') ? imageDataUrl.split(',')[1] : imageDataUrl;
    const response = await fetchImpl(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'image/png', data: base64 } }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 4000,
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  } catch {
    return null;
  }
}

export async function runPitrStudentAnalysis({ drawing, qa }, callGemini = callPitrGemini) {
  try {
    const raw = await callGemini(buildPitrStudentAnalysisPrompt(qa), drawing);
    if (!raw) return null;
    return normalizePitrStudentAnalysis(parsePitrJson(raw));
  } catch {
    return null;
  }
}

/**
 * 고정 3문항에 학생이 답한 뒤, 그림 + 그 답변을 함께 본 AI가 정확히 5개의 맞춤 문항을
 * 만든다(2단계 흐름 — 기본 문항 먼저 답변 완료 후에만 호출됨).
 * callGemini 실패/키없음/개수 부족 시 폴백 질문으로 채운다.
 */
export async function generatePitrAiQuestions(drawingDataUrl, qa, callGemini = callPitrGemini) {
  let aiQuestions = PITR_FALLBACK_AI_QUESTIONS.slice(0, 5);
  try {
    const raw = await callGemini(buildPitrQuestionPrompt(qa), drawingDataUrl);
    const parsed = raw ? parsePitrJson(raw) : null;
    if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= 5) {
      aiQuestions = parsed.questions.slice(0, 5);
    }
  } catch {
    // AI 실패는 조용히 폴백 — KFD/HTP와 동일하게 검사 진행을 막지 않는다.
  }
  return aiQuestions.map((text, i) => ({ id: `ai-${i + 1}`, text }));
}
