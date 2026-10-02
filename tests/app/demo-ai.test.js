// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { demoAiText, demoGeminiResponseBody, installDemoAiFetch, DEMO_AI_NOTICE } from '../../src/app/demo/demo-ai.js';

// 체험에서는 실제 Gemini 대신 예시 응답을 준다. 앱의 AI 기능은 프롬프트 끝의 JSON 틀대로
// 파싱하므로, 형식이 틀리면 체험에서만 화면이 깨진다.

describe('JSON 응답 틀 채우기', () => {
  const sctLikePrompt = `학생의 문장완성검사를 분석해주세요.
{
  "summary": "전체적인 심리 상태 요약 (2-3문장)",
  "categoryStatus": {
    "family": "excellent|good|needs_attention|needs_support",
    "social": "excellent|good|needs_attention|needs_support"
  },
  "strengths": ["강점 1", "강점 2", "강점 3"]
}
응답은 반드시 유효한 JSON 형식이어야 합니다.`;

  it('키와 배열 길이는 그대로, 선택지는 첫 값으로 채운다', () => {
    const parsed = JSON.parse(demoAiText(sctLikePrompt));
    expect(Object.keys(parsed)).toEqual(['summary', 'categoryStatus', 'strengths']);
    expect(parsed.categoryStatus).toEqual({ family: 'excellent', social: 'excellent' });
    expect(parsed.strengths).toHaveLength(3);
    expect(parsed.summary).toMatch(/^\(예시\)/);
  });

  it('틀 안의 주석과 끝 쉼표를 견딘다', () => {
    const parsed = JSON.parse(demoAiText('형식:\n{ "a": "설명", // 주석\n "b": [1, 2,], }'));
    expect(parsed).toEqual({ a: expect.stringMatching(/예시/), b: [1, 2] });
  });

  it('영문 키워드 값(관계 유형 등)은 그대로 둔다', () => {
    expect(JSON.parse(demoAiText('{"relationshipStyle": "balanced_harmonizer"}'))).toEqual({ relationshipStyle: 'balanced_harmonizer' });
  });

  it('틀이 없으면 체험 안내 문장', () => {
    expect(demoAiText('교사를 위한 학급 총평을 문단으로 작성해 주세요.')).toBe(DEMO_AI_NOTICE);
  });
});

describe('학생이 읽는 짧은 문장', () => {
  it('감정 기록 뒤 메시지는 그 감정을 넣은 따뜻한 예시', () => {
    const text = demoAiText('초등학생(3~6학년)이 "기대돼" 감정을 정말 많이 느끼고 있습니다. 이유: "과학관". 메시지를 3-4문장으로');
    expect(text).toContain("'기대돼'");
    expect(text).toContain('체험 모드 예시');
  });

  // 학생 '내 기록'의 AI 감정 분석: 프롬프트 안의 감정 분포 JSON은 자료이지 응답 틀이 아니다.
  // 틀로 착각하면 {"편안해":2,"걱정돼":1} 같은 숫자 JSON이 그대로 화면에 찍힌다(2026-10-02).
  it('최근 1개월 감정 분석은 숫자 JSON이 아니라 소제목이 있는 글로 답한다', () => {
    const prompt = `초등학생의 최근 1개월간 감정 기록을 분석해서 인사이트를 제공해 주세요.
- 총 기록 수: 5개
- 감정 분포: {"편안해":1,"즐거워":3,"걱정돼":1}
2. "재미있는 발견:" (굵은 글씨로 표시)
- 텍스트만 반환해주세요`;
    const text = demoAiText(prompt);
    expect(text.trim().startsWith('{')).toBe(false);
    expect(text).toContain("5번이나 기록");
    expect(text).toContain("'즐거워' 마음이 가장 자주");
    ['재미있는 발견:', '너의 감정 슈퍼파워:', '다음에 시도해볼 활동:', '체험 모드 예시'].forEach((part) => expect(text).toContain(part));
    expect(text.split('\n\n')).toHaveLength(5);
  });

  it('마음돌봄이 대화도 예시 답변', () => {
    expect(demoAiText("당신은 초등학생 전문 심리상담사 'AI 마음돌봄이'입니다.")).toContain('체험 모드 예시 답변');
  });
});

describe('fetch 가로채기', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('Gemini 주소는 Gemini 응답 모양으로 돌려주고 네트워크로 보내지 않는다', async () => {
    const real = vi.fn(async () => new Response('real'));
    const win = { fetch: real };
    installDemoAiFetch(win);
    const res = await win.fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini:generateContent?key=x', {
      method: 'POST',
      body: JSON.stringify({ contents: [{ parts: [{ text: '{"a": "b"}' }] }] }),
    });
    const json = await res.json();
    expect(real).not.toHaveBeenCalled();
    expect(JSON.parse(json.candidates[0].content.parts[0].text)).toHaveProperty('a');
  });

  it('다른 주소는 원래 fetch로 보낸다', async () => {
    const real = vi.fn(async () => new Response('real'));
    const win = { fetch: real };
    installDemoAiFetch(win);
    await win.fetch('/lang/ko.json');
    expect(real).toHaveBeenCalledTimes(1);
  });

  it('응답 본문은 callGeminiAPI가 읽는 candidates[0].content.parts[0].text 모양', () => {
    const body = demoGeminiResponseBody('hi');
    expect(typeof body.candidates[0].content.parts[0].text).toBe('string');
  });
});
