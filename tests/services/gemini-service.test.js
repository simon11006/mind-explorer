import { describe, expect, it, vi } from 'vitest';
import {
  buildGeminiRequestBody,
  callGeminiGenerateContent,
  extractGeminiText,
} from '../../src/services/gemini-service.js';

describe('gemini service', () => {
  it('builds the generateContent request body', () => {
    expect(buildGeminiRequestBody('hello', { temperature: 0.2 })).toEqual({
      contents: [{ parts: [{ text: 'hello' }] }],
      generationConfig: { temperature: 0.2 },
    });
  });

  it('extracts text from a Gemini response', () => {
    expect(extractGeminiText({
      candidates: [{ content: { parts: [{ text: 'reply' }] } }],
    })).toBe('reply');
    expect(() => extractGeminiText({ candidates: [] })).toThrow('Invalid Gemini response');
  });

  it('calls Gemini with injected fetch', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'reply' }] } }],
      }),
    }));

    await expect(callGeminiGenerateContent({
      apiKey: 'key',
      prompt: 'hello',
      generationConfig: { maxOutputTokens: 10 },
      fetchImpl,
    })).resolves.toBe('reply');

    expect(fetchImpl.mock.calls[0][0]).toContain('key=key');
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toMatchObject({
      contents: [{ parts: [{ text: 'hello' }] }],
      generationConfig: { maxOutputTokens: 10 },
    });
  });

  it('throws with status details on failed requests', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 403,
      json: async () => ({ error: 'nope' }),
    }));

    await expect(callGeminiGenerateContent({
      apiKey: 'key',
      prompt: 'hello',
      fetchImpl,
    })).rejects.toMatchObject({ status: 403, body: { error: 'nope' } });
  });
});
