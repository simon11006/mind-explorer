// Big Five 성격검사(성격돋보기) 44문항. personality-module.js의 getPersonalityQuestions()를
// 그대로 옮긴 것 — 다국어 텍스트는 window.t('personality.questions')를 우선 사용하고, 없으면
// 하드코딩된 한국어 목록으로 대체한다(영역/역채점 문항 배열은 언어와 무관하게 고정).
const FALLBACK_QUESTION_TEXTS = [
  "나는 새로운 친구를 쉽게 사귄다", "여러 사람들과 함께 있을 때 기분이 좋다", "모임이나 조별 활동에서 활발하게 참여한다",
  "먼저 다른 사람에게 말을 건다", "큰 소리로 웃고 떠드는 것을 좋아한다", "조용한 활동보다 활발한 활동을 좋아한다",
  "많은 사람 앞에서 발표하는 것이 어렵다", "혼자 있는 시간을 더 좋아한다", "새로운 사람들과 만나는 것이 즐겁다",
  "친구가 도움을 요청하면 기꺼이 도와준다", "다른 사람의 기분을 잘 이해할 수 있다", "친구와 싸우면 먼저 화해하려고 한다",
  "다른 사람을 비판하기보다 좋은 점을 찾는다", "친구들의 고민을 들어주는 것을 좋아한다", "모든 사람을 공평하게 대하려고 노력한다",
  "다른 사람을 믿기 어렵다", "내 것을 다른 사람과 나누기 싫다", "친구를 돕는 것이 즐겁다",
  "숙제를 미루지 않고 바로 한다", "내 물건을 깔끔하게 정리한다", "계획을 세우고 실행하는 것을 좋아한다",
  "약속 시간을 잘 지킨다", "맡은 일을 끝까지 완성한다", "규칙을 잘 따른다",
  "일을 대충대충 하는 편이다", "자주 물건을 잃어버린다", "목표를 정하고 노력한다",
  "걱정을 많이 하는 편이다", "기분이 자주 바뀐다", "작은 일에도 스트레스를 받는다",
  "실수할까 봐 불안해한다", "화가 나면 진정하기 어렵다", "무서운 생각이 자주 든다",
  "마음이 쉽게 상한다", "스트레스를 잘 이겨낸다", "남들보다 긴장을 많이 한다",
  "상상하는 것을 좋아한다", "새로운 것을 배우는 것이 재미있다", "상상력이 풍부하다",
  "예술 작품을 감상하는 것을 좋아한다", "호기심이 많다", "창의적인 활동을 좋아한다",
  "새로운 아이디어에 관심이 많다", "익숙한 것보다 새로운 것을 선호한다",
];

const DIMENSIONS = [
  "extraversion", "extraversion", "extraversion", "extraversion", "extraversion", "extraversion", "extraversion", "extraversion", "extraversion",
  "agreeableness", "agreeableness", "agreeableness", "agreeableness", "agreeableness", "agreeableness", "agreeableness", "agreeableness", "agreeableness",
  "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness", "conscientiousness",
  "neuroticism", "neuroticism", "neuroticism", "neuroticism", "neuroticism", "neuroticism", "neuroticism", "neuroticism", "neuroticism",
  "openness", "openness", "openness", "openness", "openness", "openness", "openness", "openness",
];

const REVERSE_ITEMS = [6, 7, 15, 16, 24, 25, 33]; // 0-based index

export function getPersonalityQuestions() {
  const questions = (typeof window !== 'undefined' && window.t && window.t('personality.questions')) || FALLBACK_QUESTION_TEXTS;
  return questions.map((text, index) => ({
    text,
    dimension: DIMENSIONS[index],
    reverse: REVERSE_ITEMS.includes(index),
  }));
}
