export const DEMO_AI_ENDPOINT = '/.netlify/functions/demo-ai';

// 모든 학생·교사 화면의 기존 Gemini 요청을 같은 서버 연결로 보낸다.
// URL이나 헤더에 들어 있던 키는 전송하지 않으며 운영 DB 객체도 전달하지 않는다.
export function createDemoAiFetch({ fetchImpl }) {
  return async (input, init = {}) => {
    const href = typeof input === 'string' ? input : input?.url || input?.href;
    let url;
    try { url = new URL(href); } catch (_) { return fetchImpl(input, init); }
    if (url.hostname !== 'generativelanguage.googleapis.com') return fetchImpl(input, init);
    if (!url.pathname.endsWith(':generateContent')) {
      return Response.json({ error: { message: '체험에서는 AI 분석과 대화만 사용할 수 있습니다.' } }, { status: 400 });
    }
    const isRequest = typeof Request !== 'undefined' && input instanceof Request;
    const announceError = () => {
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('mte-demo-ai-error', { detail: '실제 AI 분석에 실패했어요. 관리자 API 연결과 사용 한도를 확인한 뒤 다시 시도해 주세요.' }));
    };
    let response;
    try {
      response = await fetchImpl(DEMO_AI_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: init.body ?? (isRequest ? await input.clone().text() : '{}'),
        signal: init.signal || (isRequest ? input.signal : undefined),
      });
    } catch (error) {
      announceError();
      throw error;
    }
    if (!response.ok && typeof window !== 'undefined') {
      announceError();
    }
    return response;
  };
}

export async function fetchDemoAiStatus(fetchImpl = globalThis.fetch) {
  const response = await fetchImpl(DEMO_AI_ENDPOINT);
  if (!response.ok) throw new Error('체험 AI 연결을 확인하지 못했어요. 관리자 API 설정을 확인해 주세요.');
  return response.json();
}
