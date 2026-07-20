import { AppState } from '../../app/app-classic.js';
import { buildPitrQuestionPrompt, buildPitrStudentAnalysisPrompt } from '../../data/pitr-prompts.js';
import { parsePitrJson, normalizePitrStudentAnalysis } from '../../data/pitr-result-helpers.js';
import { PITR_FIXED_QUESTIONS, PITR_FALLBACK_AI_QUESTIONS } from '../../data/pitr-analysis.js';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export async function callPitrGemini(prompt, imageDataUrl, fetchImpl = fetch) {
  const apiKey = AppState?.apiKey || (typeof window !== 'undefined' ? window.getActiveApiKey?.() : '');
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
 * 그림을 기반으로 PITR 문항(고정 3 + AI 맞춤 3~5, 총 6~8문항)을 생성한다.
 * KFD의 generateKfdQuestions와 동일한 패턴 — callGemini 실패/키없음 시 폴백 질문으로 채운다.
 */
export async function generatePitrQuestions(drawingDataUrl, callGemini = callPitrGemini) {
  let aiQuestions = PITR_FALLBACK_AI_QUESTIONS.slice(0, 4);
  try {
    const raw = await callGemini(buildPitrQuestionPrompt(), drawingDataUrl);
    const parsed = raw ? parsePitrJson(raw) : null;
    if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= 3) {
      aiQuestions = parsed.questions.slice(0, 5);
    }
  } catch {
    // AI 실패는 조용히 폴백 — KFD/HTP와 동일하게 검사 진행을 막지 않는다.
  }
  const aiEntries = aiQuestions.map((text, i) => ({ id: `ai-${i + 1}`, text }));
  return [...PITR_FIXED_QUESTIONS, ...aiEntries];
}
