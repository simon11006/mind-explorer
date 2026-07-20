export const PITR_QUESTIONS = [
  {
    id: 'q1',
    question: '그림 속 사람은 누구인가요? 나와 비슷한 점이 있나요?',
    focus: '인물과 자아상 연결',
  },
  {
    id: 'q2',
    question: '비는 얼마나 세게 내리고 있나요?',
    focus: '지각된 스트레스 강도',
  },
  {
    id: 'q3',
    question: '그림 속 사람은 지금 어떤 기분인가요?',
    focus: '정서 상태',
  },
  {
    id: 'q4',
    question: '비를 막아주는 것이 있나요? 있다면 무엇인가요?',
    focus: '직접/간접 보호물과 대처 자원',
  },
  {
    id: 'q5',
    question: '이 사람에게 지금 가장 필요한 것은 무엇인가요?',
    focus: '지원 욕구',
  },
  {
    id: 'q6',
    question: '비가 그친 뒤에는 무엇을 하고 싶나요?',
    focus: '회복 기대와 미래 조망',
  },
];

const STRONG_RAIN_WORDS = ['세게', '많이', '폭우', '소나기', '엄청', '강하게', '거세', '장대비'];
const LIGHT_RAIN_WORDS = ['조금', '약하게', '가랑비', '살짝', '보슬', '적게'];
const PROTECTION_WORDS = ['우산', '우비', '비옷', '장화', '처마', '건물', '집', '나무', '자동차', '버스', '지붕'];
const NO_PROTECTION_WORDS = ['없', '아니', '몰라'];
const SUPPORT_WORDS = ['친구', '엄마', '아빠', '선생님', '가족', '도움', '쉬', '안아', '우산'];

function normalizeText(value) {
  return String(value || '').trim();
}

function responseText(responses, id) {
  const value = responses?.[id];
  if (!value) return '';
  return normalizeText(typeof value === 'string' ? value : value.answer);
}

function includesAny(text, words) {
  return words.some((word) => text.includes(word));
}

function resolveWeatherLevel(rainText) {
  if (includesAny(rainText, STRONG_RAIN_WORDS)) return '세찬 비';
  if (includesAny(rainText, LIGHT_RAIN_WORDS)) return '잔잔한 비';
  return rainText ? '조금 굵은 비' : '알 수 없는 비';
}

function resolveRiskLevel({ rainText, protectionText, needText }) {
  const strongRain = includesAny(rainText, STRONG_RAIN_WORDS);
  const noProtection = includesAny(protectionText, NO_PROTECTION_WORDS) && !includesAny(protectionText, PROTECTION_WORDS);
  const hasSupportNeed = includesAny(needText, SUPPORT_WORDS);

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

export function normalizePitrResponses(rawResponses = {}) {
  return PITR_QUESTIONS.reduce((acc, item) => {
    const existing = rawResponses[item.id];
    acc[item.id] = {
      question: item.question,
      focus: item.focus,
      answer: normalizeText(typeof existing === 'string' ? existing : existing?.answer),
    };
    return acc;
  }, {});
}

export function buildPitrFallbackAnalysis({ responses = {}, studentName = '학생', generatedAt = new Date().toISOString() } = {}) {
  const normalized = normalizePitrResponses(responses);
  const rainText = responseText(normalized, 'q2');
  const moodText = responseText(normalized, 'q3');
  const protectionText = responseText(normalized, 'q4');
  const needText = responseText(normalized, 'q5');
  const afterRainText = responseText(normalized, 'q6');

  const weatherLevel = resolveWeatherLevel(rainText);
  const hasProtection = includesAny(protectionText, PROTECTION_WORDS) && !includesAny(protectionText, NO_PROTECTION_WORDS);
  const riskSignals = resolveRiskLevel({ rainText, protectionText, needText });

  const protectionSummary = hasProtection
    ? `${studentName}님은 비를 막아주는 자원으로 "${protectionText}"을(를) 떠올렸습니다. 어려운 상황에서 사용할 수 있는 보호 자원을 인식하고 있을 가능성이 있습니다.`
    : `${studentName}님은 보호 자원을 뚜렷하게 말하지 않았습니다. 도움이 필요할 때 누구에게, 어떻게 도움을 요청할 수 있는지 함께 이야기해보면 좋습니다.`;

  return {
    studentReport: {
      title: '비 내리는 날 내 마음 탐험 결과',
      weatherSummary: `오늘 그림 속 마음의 날씨는 "${weatherLevel}"처럼 보입니다. ${rainText ? `학생이 느낀 비는 "${rainText}"입니다.` : '비의 세기는 답변에서 뚜렷하게 드러나지 않았습니다.'}`,
      strengths: protectionSummary,
      encouragement: `${studentName}님, 비가 오는 장면을 그리며 마음을 표현해준 것만으로도 충분히 멋진 탐험이었어요. 힘든 순간에는 혼자 버티기보다 도움을 말해도 괜찮아요.`,
      nextSteps: [
        '힘든 일이 생기면 믿을 수 있는 어른에게 한 문장으로 말해보기',
        '마음이 복잡할 때 잠깐 쉬거나 숨을 천천히 쉬어보기',
        afterRainText ? `비가 그친 뒤 하고 싶은 일인 "${afterRainText}"을(를) 작은 목표로 떠올려보기` : '괜찮아진 뒤 하고 싶은 일을 하나 정해보기',
      ],
    },
    teacherReport: {
      summary: `${studentName} 학생의 PITR 응답에서는 비의 강도, 보호 자원, 현재 기분, 필요 욕구를 중심으로 살펴볼 수 있습니다. 본 해석은 진단이 아니라 대화와 관찰을 돕는 참고 자료입니다.`,
      stressObservation: rainText ? `학생은 비의 세기를 "${rainText}"라고 설명했습니다.` : '비의 세기에 대한 학생 설명이 충분하지 않아 추가 대화가 필요합니다.',
      resourceObservation: protectionSummary,
      selfImageObservation: moodText ? `그림 속 사람의 기분은 "${moodText}"로 표현되었습니다.` : '그림 속 인물의 정서 설명은 비어 있습니다.',
      pdiReflection: `필요한 것: ${needText || '응답 없음'} / 비가 그친 뒤 하고 싶은 것: ${afterRainText || '응답 없음'}`,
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
        studentDescription: rainText,
        interpretedLevel: weatherLevel,
      },
      protection: {
        studentDescription: protectionText,
        hasRecognizedResource: hasProtection,
      },
      person: {
        identity: responseText(normalized, 'q1'),
        mood: moodText,
      },
      needs: {
        currentNeed: needText,
        recoveryExpectation: afterRainText,
      },
    },
    riskSignals,
    generatedAt,
    model: 'fallback-rule-v1',
  };
}
