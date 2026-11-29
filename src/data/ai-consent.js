// AI 분석을 쓰기 전에 받는 동의. 가입, 교사 설정, 관리자 설정, 로그인 안내가 모두 이 내용을 쓴다.
// 내용을 바꾸면 AI_CONSENT_VERSION도 바꿔야 모두에게 다시 동의를 받는다.
export const AI_CONSENT_VERSION = '2026-11-30';

export const AI_CONSENT_NOTICE = [
  { title: '정보를 받는 곳', text: '사용하는 API 키에 따라 Google(Gemini) 또는 OpenAI(ChatGPT)로 보냅니다. 교사가 키를 바꾸거나, 교사 키가 없을 때 관리자가 연결한 키가 바뀌면 받는 곳도 바뀔 수 있습니다.' },
  { title: '보내는 정보', text: '학생 이름과 학년·반·성별, 감정 기록과 AI 대화, 문장완성·성격·교우관계 검사 응답, 집·나무·사람·빗속의 사람·가족화 그림과 응답 가운데 사용하는 AI 기능에 필요한 정보' },
  { title: '보내는 목적', text: 'AI 피드백과 대화, 검사 분석, 교사용 보고서 작성' },
  { title: '보내는 방법과 장소', text: 'AI 기능을 사용할 때마다 인터넷으로 보냅니다. 각 회사의 국외 서버에서 처리될 수 있습니다.' },
  { title: '보관 기간', text: '각 회사의 정책과 API 계정 설정에 따라 다릅니다. 분석 결과는 마음탐험대에도 저장됩니다.' },
  { title: '동의하지 않을 때', text: '동의하지 않아도 가입할 수 있고 AI가 필요 없는 기능도 쓸 수 있지만, AI 분석 기능은 쓸 수 없습니다. 동의는 설정에서 언제든지 철회할 수 있습니다. 철회하면 이후의 AI 요청을 막으며, 열려 있는 학생 화면에는 최대 5분 뒤 적용됩니다. 이미 보낸 정보나 저장된 분석 결과는 자동으로 삭제되지 않습니다.' },
];

export const AI_CONSENT_LINKS = [
  { label: 'OpenAI 미성년자 관련 안내', url: 'https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance' },
  { label: 'Gemini API 약관', url: 'https://aistudio.google.com/docs/terms' },
];

export const AI_CONSENT_ITEMS = [
  { id: 'transfer', text: '위 내용을 확인했으며, AI 분석에 필요한 정보를 Google 또는 OpenAI에 제공하고 국외에서 처리하는 것에 동의합니다.' },
  { id: 'guardian', text: '학생과 보호자(법정대리인)에게 위 내용을 알렸으며, AI를 사용하는 모든 학생의 보호자에게 필요한 동의를 받았습니다. 동의하지 않은 학생에게는 AI 기능을 사용하지 않겠습니다.' },
  { id: 'terms', text: '사용할 AI의 약관과 나이 제한을 확인했습니다. Gemini API 약관이 만 18세 미만이 사용할 가능성이 높은 서비스에서의 사용을 제한한다는 점과, OpenAI로 만 13세 미만 등 스스로 동의할 수 없는 나이의 개인정보를 처리하려면 먼저 데이터 무보관(ZDR)을 적용해야 한다는 점을 확인했습니다. 필요한 조건을 갖추고 학교의 개인정보 처리 절차를 따르겠습니다.' },
];

const normalize = (value) => String(value ?? '').trim();
const PLACE_KEYS = ['school', 'grade', 'class'];

// place: 교사는 담당 학급, 관리자는 생략한다.
export function createAiConsent(place, now = new Date()) {
  return {
    version: AI_CONSENT_VERSION,
    items: AI_CONSENT_ITEMS.map(({ id }) => id),
    agreedAt: now.toISOString(),
    withdrawnAt: null,
    ...(place ? Object.fromEntries(PLACE_KEYS.map((key) => [key, normalize(place[key])])) : {}),
  };
}

// 보호자 동의는 학급마다 확인해야 하므로, 담당 학급이 바뀌면 다시 동의를 받는다.
export function isAiConsentValid(consent, place) {
  if (!consent?.agreedAt || consent.withdrawnAt || consent.version !== AI_CONSENT_VERSION) return false;
  if (!AI_CONSENT_ITEMS.every(({ id }) => consent.items?.includes(id))) return false;
  return !place || PLACE_KEYS.every((key) => normalize(consent[key]) === normalize(place[key]));
}
