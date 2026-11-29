/*
 * 관리자가 고를 수 있는 AI 모델과 공식 요금(100만 토큰당 미국 달러, 표준 요금, 저렴한 순서).
 * 이미지를 읽을 수 있고, 확인한 날 새 사용자도 쓸 수 있으며, 앱이 쓰는 요청 방식에 맞는 모델만 넣는다.
 * 자동으로 바뀌지 않으므로, 고칠 때는 공식 요금표와 종료 예정일을 확인하고 AI_PRICES_CHECKED_AT도 바꾼다.
 * 첫 번째 모델이 기본 모델이다(ai-models-repository.js).
 */
export const AI_PRICES_CHECKED_AT = '2026년 11월 30일';

// 2027년 1월 1일부터 요금이 오르는 Gemini 모델
const GEMINI_FLASH_2027 = { from: '2027-01-01', input: 1.5, output: 7.5 };
const GEMINI_FLASH_NOTE = '2027년 1월 1일부터 입력 $1.50, 출력 $7.50';

export const AI_MODEL_CATALOG = {
  gemini: {
    priceUrl: 'https://aistudio.google.com/docs/pricing',
    models: [
      { id: 'gemini-3.1-flash-lite', input: 0.25, output: 1.5, note: '이르면 2027년 5월 7일 종료' },
      { id: 'gemini-3.5-flash-lite', input: 0.3, output: 2.5 },
      { id: 'gemini-3.6-flash', input: 0.75, output: 3.75, next: GEMINI_FLASH_2027, note: GEMINI_FLASH_NOTE },
      { id: 'gemini-3.8-flash', input: 0.75, output: 3.75, next: GEMINI_FLASH_2027, note: GEMINI_FLASH_NOTE },
      { id: 'gemini-4-hydrogen', input: 1.5, output: 7.5 },
    ],
  },
  openai: {
    priceUrl: 'https://developers.openai.com/api/docs/pricing',
    models: [
      { id: 'gpt-6-luna', input: 0.1, output: 0.5 },
      { id: 'gpt-5.6-luna', input: 0.2, output: 1.2 },
      { id: 'gpt-5.4-mini', input: 0.75, output: 4.5 },
      { id: 'gpt-6.1-terra', input: 1, output: 5 },
      { id: 'gpt-6.2-sol', input: 2, output: 10 },
    ],
  },
};

export function getModelPrice({ input, output, next }, now = new Date()) {
  return next && now >= new Date(next.from)
    ? { input: next.input, output: next.output }
    : { input, output };
}

export function formatPrice(price) {
  return `$${price.toFixed(2)}`;
}
