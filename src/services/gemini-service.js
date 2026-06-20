export const GEMINI_FLASH_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export function buildGeminiRequestBody(prompt, generationConfig = {}) {
  return {
    contents: [{
      parts: [{ text: prompt }],
    }],
    generationConfig,
  };
}

export function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts) || !parts[0]?.text) {
    throw new Error('Invalid Gemini response');
  }
  return parts[0].text;
}

export async function callGeminiGenerateContent({
  apiKey,
  prompt,
  generationConfig,
  fetchImpl = fetch,
}) {
  if (!apiKey) {
    throw new Error('Missing Gemini API key');
  }
  if (!prompt) {
    throw new Error('Missing Gemini prompt');
  }

  const response = await fetchImpl(`${GEMINI_FLASH_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(buildGeminiRequestBody(prompt, generationConfig)),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const error = new Error(`Gemini request failed: ${response.status}`);
    error.status = response.status;
    error.body = errorBody;
    throw error;
  }

  return extractGeminiText(await response.json());
}
