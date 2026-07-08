import { AppState } from '../../app/app-classic.js';
import { buildPitrStudentAnalysisPrompt } from '../../data/pitr-prompts.js';
import { parsePitrJson, normalizePitrStudentAnalysis } from '../../data/pitr-result-helpers.js';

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

export async function runPitrStudentAnalysis({ drawing, responses }, callGemini = callPitrGemini) {
  try {
    const raw = await callGemini(buildPitrStudentAnalysisPrompt(responses), drawing);
    if (!raw) return null;
    return normalizePitrStudentAnalysis(parsePitrJson(raw));
  } catch {
    return null;
  }
}
