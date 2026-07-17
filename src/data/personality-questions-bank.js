// Big Five 성격검사(성격돋보기) 문항은행.
//
// v2 (현행, 60문항): BFI-2(Soto & John, 2017)의 요인-하위요인 구조를 초등학생 수준으로
// 번안한 것. 5요인 × 3하위요인(facet) × 4문항. 하위요인당 1문항은 역채점이며, 아동의
// 부정문 이해 문제를 피하기 위해 "~하지 않는다" 대신 반대 극을 긍정문으로 서술한다.
// 문항은 E→A→C→N→O 순환으로 배치해 같은 요인 문항 간격을 5로 유지한다(응답 세트 통제).
//
// v1 (레거시, 44문항): 2026-07 이전에 저장된 결과의 answers(길이 44)를 재분석할 때만
// 사용한다. 역채점 키는 classic 원본 기준으로 올바르게 유지한다(React 이전 당시
// REVERSE_ITEMS 인덱스가 한 칸 밀려 "스트레스를 잘 이겨낸다"가 정채점되던 버그를 바로잡음).
//
// 다국어: lang/translations.js의 personality.questions 배열(ko/en/th)이 이 목록과 1:1
// 순서로 유지되어야 하며, 길이가 다르면 안전하게 아래 한국어 텍스트로 폴백한다.

// 요인별 하위요인 문항(하위요인 내 순서: 정채점 3 + 역채점 1). 배치는 아래에서 순환 생성.
const DOMAIN_ITEMS = {
  extraversion: [
    { text: '나는 새로운 친구를 쉽게 사귄다', facet: 'sociability', reverse: false },
    { text: '친구들과 함께 있으면 기운이 난다', facet: 'sociability', reverse: false },
    { text: '처음 만난 친구에게도 먼저 말을 건다', facet: 'sociability', reverse: false },
    { text: '여럿이 노는 것보다 혼자 조용히 지내는 게 더 좋다', facet: 'sociability', reverse: true },
    { text: '모둠 활동에서 내 생각을 먼저 말한다', facet: 'assertiveness', reverse: false },
    { text: '여러 사람 앞에서 발표할 때도 자신 있게 말한다', facet: 'assertiveness', reverse: false },
    { text: '친구들과 놀 때 놀이를 이끄는 편이다', facet: 'assertiveness', reverse: false },
    { text: '하고 싶은 말이 있어도 나서지 않고 조용히 있는 편이다', facet: 'assertiveness', reverse: true },
    { text: '몸을 움직이며 노는 활동을 하면 신이 난다', facet: 'energy', reverse: false },
    { text: '하루 종일 지치지 않고 신나게 활동할 수 있다', facet: 'energy', reverse: false },
    { text: '신나는 일이 있으면 기분을 큰 소리로 표현한다', facet: 'energy', reverse: false },
    { text: '활발한 놀이보다 조용한 활동이 더 좋다', facet: 'energy', reverse: true },
  ],
  agreeableness: [
    { text: '힘들어하는 친구를 보면 도와주고 싶다', facet: 'compassion', reverse: false },
    { text: '슬퍼하는 친구가 있으면 다가가서 위로해 준다', facet: 'compassion', reverse: false },
    { text: '아픈 친구나 동물을 보면 마음이 쓰인다', facet: 'compassion', reverse: false },
    { text: '다른 친구의 일에는 별로 관심이 가지 않는다', facet: 'compassion', reverse: true },
    { text: '내 생각과 달라도 친구의 말을 끝까지 듣는다', facet: 'respectfulness', reverse: false },
    { text: '친구와 다투면 먼저 화해하려고 한다', facet: 'respectfulness', reverse: false },
    { text: '어른이나 친구에게 예의 바르게 말하려고 한다', facet: 'respectfulness', reverse: false },
    { text: '친구들과 말다툼을 자주 한다', facet: 'respectfulness', reverse: true },
    { text: '친구들이 나와 한 약속을 지킬 거라고 믿는다', facet: 'trust', reverse: false },
    { text: '사람들은 대부분 착한 마음을 가지고 있다고 생각한다', facet: 'trust', reverse: false },
    { text: '친구에게 내 물건을 빌려줄 수 있다', facet: 'trust', reverse: false },
    { text: '다른 사람이 나를 속일지도 모른다고 자주 의심한다', facet: 'trust', reverse: true },
  ],
  conscientiousness: [
    { text: '내 책상과 물건을 깔끔하게 정리한다', facet: 'organization', reverse: false },
    { text: '학교 갈 준비물을 미리 챙겨 둔다', facet: 'organization', reverse: false },
    { text: '일을 시작하기 전에 어떤 순서로 할지 생각한다', facet: 'organization', reverse: false },
    { text: '물건을 어디에 두었는지 잊어버려서 자주 찾아다닌다', facet: 'organization', reverse: true },
    { text: '해야 할 일을 미루지 않고 바로 시작한다', facet: 'productiveness', reverse: false },
    { text: '한번 시작한 일은 끝까지 마친다', facet: 'productiveness', reverse: false },
    { text: '숙제나 할 일을 정해진 시간 안에 끝낸다', facet: 'productiveness', reverse: false },
    { text: '하기 싫은 일은 대충 하고 넘어갈 때가 많다', facet: 'productiveness', reverse: true },
    { text: '학교에서 맡은 역할을 잊지 않고 해낸다', facet: 'responsibility', reverse: false },
    { text: '친구와 한 약속을 잘 지킨다', facet: 'responsibility', reverse: false },
    { text: '내가 한 일에 실수가 있으면 스스로 바로잡는다', facet: 'responsibility', reverse: false },
    { text: '맡은 일을 깜빡 잊어버릴 때가 많다', facet: 'responsibility', reverse: true },
  ],
  neuroticism: [
    { text: '걱정되는 일이 자주 있다', facet: 'anxiety', reverse: false },
    { text: '시험이나 발표를 앞두면 몹시 긴장된다', facet: 'anxiety', reverse: false },
    { text: '나쁜 일이 생길까 봐 불안할 때가 많다', facet: 'anxiety', reverse: false },
    { text: '걱정거리가 생겨도 금방 마음이 편안해진다', facet: 'anxiety', reverse: true },
    { text: '이유 없이 우울하거나 슬퍼질 때가 있다', facet: 'depression', reverse: false },
    { text: '일이 잘 안 풀리면 내가 못나서 그런 것 같다', facet: 'depression', reverse: false },
    { text: '기운이 없고 아무것도 하기 싫은 날이 있다', facet: 'depression', reverse: false },
    { text: '나는 거의 언제나 마음이 편안하다', facet: 'depression', reverse: true },
    { text: '기분이 갑자기 확 바뀔 때가 많다', facet: 'volatility', reverse: false },
    { text: '화가 나면 스스로 진정하기 어렵다', facet: 'volatility', reverse: false },
    { text: '작은 일에도 짜증이 날 때가 많다', facet: 'volatility', reverse: false },
    { text: '속상한 일이 있어도 금방 괜찮아진다', facet: 'volatility', reverse: true },
  ],
  openness: [
    { text: '새로운 것을 배우는 일이 재미있다', facet: 'curiosity', reverse: false },
    { text: '궁금한 것이 생기면 스스로 찾아본다', facet: 'curiosity', reverse: false },
    { text: "'왜 그럴까?' 하고 이것저것 궁금해한다", facet: 'curiosity', reverse: false },
    { text: '잘 모르는 것이 나와도 별로 궁금하지 않다', facet: 'curiosity', reverse: true },
    { text: '아름다운 그림이나 음악을 보고 들으면 마음이 움직인다', facet: 'aesthetics', reverse: false },
    { text: '자연의 멋진 모습을 한참 바라볼 때가 있다', facet: 'aesthetics', reverse: false },
    { text: '노래, 그림, 춤 같은 예술 활동을 좋아한다', facet: 'aesthetics', reverse: false },
    { text: '그림이나 음악에는 별로 관심이 없다', facet: 'aesthetics', reverse: true },
    { text: '새로운 이야기나 그림을 스스로 만들어 내는 것을 좋아한다', facet: 'imagination', reverse: false },
    { text: '머릿속으로 새로운 것을 상상하는 일을 즐긴다', facet: 'imagination', reverse: false },
    { text: '남들과 다른 새로운 방법을 생각해 내곤 한다', facet: 'imagination', reverse: false },
    { text: '새로운 방법을 시도하기보다 늘 하던 방법이 편하다', facet: 'imagination', reverse: true },
  ],
};

const DOMAIN_ORDER = ['extraversion', 'agreeableness', 'conscientiousness', 'neuroticism', 'openness'];

// E→A→C→N→O 순환 배치(12라운드 × 5요인 = 60문항).
export const PERSONALITY_ITEMS_V2 = Array.from({ length: 12 }, (_, round) => (
  DOMAIN_ORDER.map((dimension) => ({ dimension, ...DOMAIN_ITEMS[dimension][round] }))
)).flat();

// ── v1 레거시(44문항) ─────────────────────────────────────────────────────────
// 2026-07 이전 저장 결과(answers 길이 44) 재분석 전용. 텍스트/순서는 당시 그대로,
// 역채점 키는 classic 원본과 동일하게 유지한다(34번 "스트레스를 잘 이겨낸다"가 역채점).
const LEGACY_V1_TEXTS = [
  '나는 새로운 친구를 쉽게 사귄다', '여러 사람들과 함께 있을 때 기분이 좋다', '모임이나 조별 활동에서 활발하게 참여한다',
  '먼저 다른 사람에게 말을 건다', '큰 소리로 웃고 떠드는 것을 좋아한다', '조용한 활동보다 활발한 활동을 좋아한다',
  '많은 사람 앞에서 발표하는 것이 어렵다', '혼자 있는 시간을 더 좋아한다', '새로운 사람들과 만나는 것이 즐겁다',
  '친구가 도움을 요청하면 기꺼이 도와준다', '다른 사람의 기분을 잘 이해할 수 있다', '친구와 싸우면 먼저 화해하려고 한다',
  '다른 사람을 비판하기보다 좋은 점을 찾는다', '친구들의 고민을 들어주는 것을 좋아한다', '모든 사람을 공평하게 대하려고 노력한다',
  '다른 사람을 믿기 어렵다', '내 것을 다른 사람과 나누기 싫다', '친구를 돕는 것이 즐겁다',
  '숙제를 미루지 않고 바로 한다', '내 물건을 깔끔하게 정리한다', '계획을 세우고 실행하는 것을 좋아한다',
  '약속 시간을 잘 지킨다', '맡은 일을 끝까지 완성한다', '규칙을 잘 따른다',
  '일을 대충대충 하는 편이다', '자주 물건을 잃어버린다', '목표를 정하고 노력한다',
  '걱정을 많이 하는 편이다', '기분이 자주 바뀐다', '작은 일에도 스트레스를 받는다',
  '실수할까 봐 불안해한다', '화가 나면 진정하기 어렵다', '무서운 생각이 자주 든다',
  '마음이 쉽게 상한다', '스트레스를 잘 이겨낸다', '남들보다 긴장을 많이 한다',
  '상상하는 것을 좋아한다', '새로운 것을 배우는 것이 재미있다', '상상력이 풍부하다',
  '예술 작품을 감상하는 것을 좋아한다', '호기심이 많다', '창의적인 활동을 좋아한다',
  '새로운 아이디어에 관심이 많다', '익숙한 것보다 새로운 것을 선호한다',
];

const LEGACY_V1_DIMENSIONS = [
  ...Array(9).fill('extraversion'),
  ...Array(9).fill('agreeableness'),
  ...Array(9).fill('conscientiousness'),
  ...Array(9).fill('neuroticism'),
  ...Array(8).fill('openness'),
];

const LEGACY_V1_REVERSE = [6, 7, 15, 16, 24, 25, 34]; // 0-based index

export const PERSONALITY_ITEMS_V1 = LEGACY_V1_TEXTS.map((text, index) => ({
  text,
  dimension: LEGACY_V1_DIMENSIONS[index],
  reverse: LEGACY_V1_REVERSE.includes(index),
}));

// ── 조회 API ─────────────────────────────────────────────────────────────────

// 번역 배열(window.t)은 현행 문항 수와 정확히 일치할 때만 사용한다. 언어 파일이 아직
// 구버전(44문항)이거나 손상된 경우 한국어 기본 텍스트로 폴백해 dimension 매핑이 깨지는
// 것을 막는다.
export function getPersonalityQuestions() {
  const translated = (typeof window !== 'undefined' && window.t && window.t('personality.questions')) || null;
  const useTranslated = Array.isArray(translated) && translated.length === PERSONALITY_ITEMS_V2.length;
  return PERSONALITY_ITEMS_V2.map((item, index) => ({
    ...item,
    text: useTranslated ? translated[index] : item.text,
  }));
}

// 저장된 결과의 answers 길이로 문항표 버전을 해석한다. 44=v1(레거시), 그 외=현행 v2.
// 재분석/신뢰도 계산이 구버전 답안을 현행 문항표로 잘못 채점하는 것을 막는다.
export function getPersonalityQuestionsForAnswerCount(answerCount) {
  if (answerCount === PERSONALITY_ITEMS_V1.length) {
    return PERSONALITY_ITEMS_V1.map((item) => ({ ...item }));
  }
  return getPersonalityQuestions();
}
