// 고정 5문항(문헌 표준 사후질문 PDI)을 먼저 답하게 한 뒤, 그 답변 + 그림을 함께 본 AI가
// 정확히 5개의 맞춤 문항을 만든다(buildPitrQuestionPrompt).
// KFD와 동일한 "기본 5문항 → 그림+답변 기반 추가 5문항" 2단계 형식.
//
// 문헌 근거: PITR/DAPR의 표준 PDI는 통상 ① 이 사람은 누구인가 ② 몇 살인가 ③ 무엇을 하고
// 있는가 ④ 기분은 어떤가 ⑤ 필요한 것은 무엇인가 ⑥ 비에 젖어 있는가 ⑦ 바람이 불고 있는가
// 7항목으로 제시된다(Verinis et al. 1974; Willis, Joy & Kaiser 2010 계열 채점 체계 및 국내
// 미술심리진단 강의자료). 이 중 초등학생 대상으로 5문항을 선별했다:
//  - ②(나이)는 제외 — 아동에게는 "나와 비슷한 점"으로 동일시를 직접 묻는 편이 회수율이 높다.
//  - ⑦(바람)은 제외하고 ⑥(젖음)과 비의 양을 하나로 묶어 스트레스 지각 문항으로 통합했다.
//  - 제외한 항목은 AI 추가 문항/폴백에서 다루므로 문헌 항목이 누락되지는 않는다.
export const PITR_FIXED_QUESTIONS = [
  { id: 'person', text: '그림 속 사람은 누구인가요? 나와 비슷한 점이 있나요?' }, // ① 인물 식별 + 자아 동일시
  { id: 'doing', text: '그림 속 사람은 지금 무엇을 하고 있나요?' }, // ③ 행위
  { id: 'feeling', text: '그림 속 사람은 지금 어떤 기분인가요?' }, // ④ 정서 상태
  { id: 'rain', text: '비는 얼마나 내리고 있나요? 그리고 이 사람은 비에 젖었나요?' }, // ⑥ 스트레스 지각
  { id: 'need', text: '이 사람에게 지금 가장 필요한 것은 무엇인가요?' }, // ⑤ 대처 자원 / 지원 욕구
];

// 고정 5문항과 주제가 겹치지 않는 것만 둔다(AI 생성 실패 시 그대로 노출되므로, 겹치면
// 학생이 같은 질문을 두 번 받는다). 각 항목은 PITR 채점 지표(보호물·바람·지지 자원)나
// 문헌 PDI 확장 항목(회복 기대)에 대응한다.
export const PITR_FALLBACK_AI_QUESTIONS = [
  '비를 막아주는 것이 있나요? 있다면 그것은 무엇인가요?', // 대처 자원 — 직접·간접 보호물
  '바람도 불고 있나요? 얼마나 세게 불고 있나요?', // 스트레스 지표 — 바람(고정문항에서 제외한 PDI 항목)
  '이 장면은 언제, 어디에서 일어나는 일인가요?', // 상황 맥락
  '비가 그친 뒤에 이 사람은 무엇을 하고 싶을까요?', // 회복 기대
  '이 사람을 도와줄 수 있는 사람이 있다면 누구일까요?', // 사회적 지지 자원
];

/** 질문 목록과 id별 답변 맵을 짝지어, 빈 답변(공백만 포함)은 제외한다. KFD의 buildAnswerList와 동일한 규칙. */
export function buildPitrAnswerList(questions, answersById) {
  return questions
    .map((q) => ({ id: q.id, question: q.text, answer: (answersById[q.id] || '').trim() }))
    .filter((a) => a.answer.length > 0);
}

const STRONG_RAIN_WORDS = ['세게', '많이', '폭우', '소나기', '엄청', '강하게', '거세', '장대비'];
const LIGHT_RAIN_WORDS = ['조금', '약하게', '가랑비', '살짝', '보슬', '적게'];
const PROTECTION_WORDS = ['우산', '우비', '비옷', '장화', '처마', '건물', '집', '나무', '자동차', '버스', '지붕'];
const NO_PROTECTION_WORDS = ['없', '아니', '몰라'];
const SUPPORT_WORDS = ['친구', '엄마', '아빠', '선생님', '가족', '도움', '쉬', '안아', '우산'];

function normalizeText(value) {
  return String(value || '').trim();
}

function includesAny(text, words) {
  return words.some((word) => text.includes(word));
}

function resolveWeatherLevel(allText) {
  if (includesAny(allText, STRONG_RAIN_WORDS)) return '세찬 비';
  if (includesAny(allText, LIGHT_RAIN_WORDS)) return '잔잔한 비';
  return allText ? '조금 굵은 비' : '알 수 없는 비';
}

function resolveRiskLevel({ allText, hasProtectionMention, hasSupportNeed }) {
  const strongRain = includesAny(allText, STRONG_RAIN_WORDS);
  const noProtection = includesAny(allText, NO_PROTECTION_WORDS) && !hasProtectionMention;

  if (strongRain && noProtection) {
    return {
      level: 'attention',
      reasons: ['학생이 비를 강하게 지각하고 보호 자원을 거의 언급하지 않았습니다.'],
    };
  }
  if (strongRain || noProtection || hasSupportNeed) {
    return {
      level: 'medium',
      reasons: ['스트레스 지각 또는 지원 욕구가 일부 드러납니다.'],
    };
  }
  return {
    level: 'low',
    reasons: ['그림 설명에서 활용 가능한 대처 자원이나 회복 기대가 확인됩니다.'],
  };
}

/**
 * qa: [{ id, question, answer }] — 고정 5문항 + AI 맞춤 5문항이 섞여 있고, 어떤 질문이
 * 정확히 어떤 내용(비 강도/보호물/필요한 것)을 물었는지는 AI가 매번 다르게 구성하므로
 * 특정 id에서 값을 꺼내는 대신 전체 답변 텍스트를 합쳐 키워드로 판단한다.
 */
export function buildPitrFallbackAnalysis({ qa = [], studentName = '학생', generatedAt = new Date().toISOString() } = {}) {
  const allText = qa.map((item) => normalizeText(item.answer)).join(' ');
  const weatherLevel = resolveWeatherLevel(allText);
  const hasProtectionMention = includesAny(allText, PROTECTION_WORDS) && !includesAny(allText, NO_PROTECTION_WORDS);
  const hasSupportNeed = includesAny(allText, SUPPORT_WORDS);
  const riskSignals = resolveRiskLevel({ allText, hasProtectionMention, hasSupportNeed });

  const protectionSummary = hasProtectionMention
    ? `${studentName}님의 답변에서 비를 막아주는 자원에 대한 언급이 확인됩니다. 어려운 상황에서 사용할 수 있는 보호 자원을 인식하고 있을 가능성이 있습니다.`
    : `${studentName}님은 보호 자원을 뚜렷하게 말하지 않았습니다. 도움이 필요할 때 누구에게, 어떻게 도움을 요청할 수 있는지 함께 이야기해보면 좋습니다.`;

  return {
    studentReport: {
      title: '비 내리는 날 내 마음 탐험 결과',
      weatherSummary: `오늘 그림 속 마음의 날씨는 "${weatherLevel}"처럼 보입니다.`,
      strengths: protectionSummary,
      encouragement: `${studentName}님, 비가 오는 장면을 그리며 마음을 표현해준 것만으로도 충분히 멋진 탐험이었어요. 힘든 순간에는 혼자 버티기보다 도움을 말해도 괜찮아요.`,
      nextSteps: [
        '힘든 일이 생기면 믿을 수 있는 어른에게 한 문장으로 말해보기',
        '마음이 복잡할 때 잠깐 쉬거나 숨을 천천히 쉬어보기',
        '괜찮아진 뒤 하고 싶은 일을 하나 정해보기',
      ],
    },
    teacherReport: {
      summary: `${studentName} 학생의 PITR 응답에서는 비의 강도, 보호 자원, 현재 기분, 필요 욕구를 중심으로 살펴볼 수 있습니다. 본 해석은 진단이 아니라 대화와 관찰을 돕는 참고 자료입니다.`,
      stressObservation: allText ? `학생 답변에서 비의 세기와 관련된 표현을 확인할 수 있습니다.` : '비의 세기에 대한 학생 설명이 충분하지 않아 추가 대화가 필요합니다.',
      resourceObservation: protectionSummary,
      selfImageObservation: allText ? '그림 속 인물의 정서에 대한 학생의 설명을 답변에서 확인할 수 있습니다.' : '그림 속 인물의 정서 설명은 비어 있습니다.',
      pdiReflection: qa.map((item) => `${item.question} → ${item.answer || '응답 없음'}`).join(' / '),
      conversationStarters: [
        '그림 속 사람이 가장 힘들어 보이는 순간은 언제였니?',
        '이 사람이 도움을 받을 수 있다면 누구에게 받을 수 있을까?',
        '비가 조금 약해지게 하려면 학교에서 어떤 도움이 있으면 좋을까?',
      ],
      supportPlan: [
        '평소 쉬는 시간과 수업 중 표정, 또래 상호작용 변화를 함께 관찰합니다.',
        '학생의 답변을 단정적으로 해석하지 말고 그림 설명을 다시 물어보며 의미를 확인합니다.',
        '보호 자원이 약하게 표현된 경우 도움 요청 문장을 연습할 기회를 제공합니다.',
      ],
      cautions: [
        'PITR은 표준화된 진단 도구가 아니며 상담 보조 자료로만 활용합니다.',
        '그림의 상징은 아동의 발달 수준과 개인적 설명을 함께 고려해야 합니다.',
      ],
    },
    observations: {
      rain: {
        interpretedLevel: weatherLevel,
      },
      protection: {
        hasRecognizedResource: hasProtectionMention,
      },
    },
    riskSignals,
    generatedAt,
    model: 'fallback-rule-v1',
  };
}
