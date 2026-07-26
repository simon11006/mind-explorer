// 문장완성검사(SCT)의 순수 헬퍼 + 폴백 분석 생성 함수들. sct-module.js가 갖고 있던 로직을
// 그대로 옮긴 것이다. SCTState 전역 상태를 직접 읽던 부분은 매개변수로 주입받는다.

export function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// 학년별 문항 수 규칙 + 영역별 균등 선택. sct-module.js의 selectRandomQuestions()를
// 그대로 옮긴 것(전역 AppState/window.getSCTQuestions를 직접 읽던 부분은 인자로 주입받는다).
//
// 문항 수 근거(2026-07 상향 조정): 국내 아동용 SCT 표준은 30~33문항이다
// (학지사 인싸이트 SCT-C 30문항 / 임상 현장 전통 양식 33문항, 둘 다 가족·사회·학교·자기
// 4영역 구성). 기존 값(16/20/24/28)은 표준의 절반~근접 수준이라 특히 저학년에서 영역당
// 표집이 부족했다. 5~6학년은 표준 범위인 32문항으로 맞추고, 3~4학년은 쓰기 속도와
// 집중 지속시간을 고려해 24/28로 낮춘 절충값을 쓴다.
// ⚠️ 아래 값은 4의 배수여야 한다 — 4영역 균등 배분(base 60% + variable 40%) 계산이
// 나머지 없이 떨어져야 총합이 정확히 questionCount가 된다. 은행은 영역당 12문항이므로
// 영역당 최대 8문항(=32)까지만 안전하다.
export const SCT_QUESTION_COUNTS = { '3': 24, '4': 28, '5': 32, '6': 32 };

export function selectSctQuestions(grade, translatedQuestions) {
  const questionCounts = SCT_QUESTION_COUNTS;
  const questionCount = questionCounts[grade] || questionCounts['3'];

  const categories = ['family', 'social', 'school', 'self'];
  const baseQuestionsPerCategory = Math.floor((questionCount / categories.length) * 0.6);
  const variableQuestionsPerCategory = Math.ceil((questionCount / categories.length) * 0.4);

  let selectedQuestions = [];

  categories.forEach((category) => {
    const categoryQuestions = translatedQuestions.filter((q) => q.category === category);
    const shuffledCategoryQuestions = shuffleArray(categoryQuestions);
    const baseQuestions = shuffledCategoryQuestions.slice(0, baseQuestionsPerCategory);
    const remainingQuestions = shuffledCategoryQuestions.slice(baseQuestionsPerCategory);
    const variableQuestions = remainingQuestions.slice(0, variableQuestionsPerCategory);
    selectedQuestions = [...selectedQuestions, ...baseQuestions, ...variableQuestions];
  });

  const totalSelectedCount = selectedQuestions.length;
  const remaining = questionCount - totalSelectedCount;

  if (remaining > 0) {
    const allSelectedIds = selectedQuestions.map((q) => q.id);
    const unusedQuestions = translatedQuestions.filter((q) => !allSelectedIds.includes(q.id));
    const additionalQuestions = shuffleArray(unusedQuestions).slice(0, remaining);
    selectedQuestions = [...selectedQuestions, ...additionalQuestions];
  }

  return shuffleArray(selectedQuestions);
}

// analysisResults: 분석 결과, answers: SCTState.answers
export function isValidSctAnswers(analysisResults, answers) {
  if (!analysisResults || !analysisResults.summary) {
    return false;
  }

  const answerEntries = Object.values(answers || {});
  const totalAnswers = Object.keys(answers || {}).length;
  if (totalAnswers < 15) {
    return false;
  }

  const invalidAnswers = answerEntries.filter((answer) => {
    const text = (answer || '').toString().trim().toLowerCase();
    return text.length < 2
      || /^[ㄱ-ㅎㅏ-ㅣ]+$/.test(text)
      || /^[0-9]+$/.test(text)
      || /^[a-z]+$/.test(text)
      || /^(몰라|없어|그냥|...|ㅋㅋ|ㅎㅎ|ㅠㅠ|ㅁㄴㅇ)$/.test(text);
  });

  const invalidRatio = answerEntries.length > 0 ? invalidAnswers.length / answerEntries.length : 0;

  return invalidRatio < 0.5;
}

// selectedQuestions: SCTState.selectedQuestions, answers: SCTState.answers
export function categorizeSctResponses(selectedQuestions, answers) {
  const categories = {
    family: [],
    social: [],
    school: [],
    self: [],
  };

  selectedQuestions.forEach((question) => {
    const answer = answers[question.id];
    if (answer && answer.trim()) {
      categories[question.category].push({
        question: question.text,
        answer,
        interpretKey: question.interpretKey,
      });
    }
  });

  return categories;
}

export function createFallbackAnalysis(responseText) {
  const positiveKeywords = ['좋', '행복', '사랑', '친구', '재미', '즐거', '기쁘', '좋아'];
  const concernKeywords = ['싫', '화', '슬프', '무서', '걱정', '힘들', '어려', '외로'];

  const textLower = responseText.toLowerCase();
  const positiveCount = positiveKeywords.filter((word) => textLower.includes(word)).length;
  const concernCount = concernKeywords.filter((word) => textLower.includes(word)).length;

  let overallStatus = 'good';
  let summaryText = 'SCT 검사에 성실하게 참여해주셔서 감사합니다. 건강한 마음 상태를 보여주고 있습니다.';

  if (concernCount > positiveCount && concernCount > 2) {
    overallStatus = 'needs_attention';
    summaryText = 'SCT 검사에 참여해주셔서 감사합니다. 몇 가지 관심이 필요한 영역이 발견되었습니다.';
  } else if (positiveCount > concernCount + 2) {
    overallStatus = 'excellent';
    summaryText = 'SCT 검사에 참여해주셔서 감사합니다. 매우 긍정적이고 건강한 마음 상태를 보여주고 있습니다.';
  }

  return {
    summary: summaryText,
    categoryResults: {
      family: '가족 영역에서 나타난 응답 패턴을 통해 가족 관계에 대한 인식과 정서적 연결을 살펴볼 수 있었습니다.',
      social: '사회 영역에서의 응답을 통해 또래 관계와 사회적 상호작용에 대한 태도를 확인할 수 있었습니다.',
      school: '학교 영역에서의 응답을 통해 학습 환경과 학교 생활에 대한 적응 정도를 파악할 수 있었습니다.',
      self: '자기 영역에서의 응답을 통해 자아 인식과 자기 이해 수준을 살펴볼 수 있었습니다.',
    },
    categoryStatus: {
      family: overallStatus,
      social: overallStatus,
      school: overallStatus,
      self: overallStatus,
    },
    strengths: [
      '마음속 생각과 느낌을 언어로 표현할 수 있는 의사소통 능력과 어휘력이 풍부합니다',
      '자신에 대해 깊이 생각해보고 이해하려고 노력하는 자기성찰 능력과 내적 탐구력이 있습니다',
      '주어진 문장을 나만의 방식으로 완성하는 창의적 사고력과 상상력이 발달되어 있습니다',
    ],
    suggestions: [
      '자신의 감정과 생각을 글이나 말로 계속 표현해보는 연습을 해보세요',
      '가족이나 친구들과 마음속 이야기를 나누는 시간을 가져보세요',
      '새로운 활동이나 취미를 통해 자신의 숨겨진 강점을 발견해보세요',
    ],
  };
}

export function generateBasicAnalysis(categorizedResponses) {
  const responseCounts = Object.values(categorizedResponses).map((category) => category.length);
  const totalResponses = responseCounts.reduce((sum, count) => sum + count, 0);

  if (totalResponses === 0) {
    return {
      summary: '모든 문항에 응답해주셔서 감사합니다. 분석을 위해 더 많은 정보가 필요할 수 있습니다.',
      categoryResults: {
        family: '가족 영역에 대한 응답이 충분하지 않습니다.',
        social: '사회 영역에 대한 응답이 충분하지 않습니다.',
        school: '학교 영역에 대한 응답이 충분하지 않습니다.',
        self: '자기 영역에 대한 응답이 충분하지 않습니다.',
      },
      categoryStatus: {
        family: 'needs_attention',
        social: 'needs_attention',
        school: 'needs_attention',
        self: 'needs_attention',
      },
      strengths: [
        '끝까지 포기하지 않고 문장완성 활동에 참여하는 성실함과 꾸준함이 있습니다',
        '자신의 솔직한 생각과 마음을 드러내는 용기와 진정성을 가지고 있습니다',
        '자기 자신을 더 잘 알고 이해하기 위해 노력하는 자기계발 의지와 성장 동기가 있습니다',
      ],
      suggestions: [
        '자신의 감정과 생각을 계속 표현해보기',
        '다양한 상황에서 자신의 반응 관찰하기',
        '가족, 친구들과 더 많이 대화하기',
      ],
    };
  }

  return {
    summary: 'SCT 검사에 성실하게 참여해주셔서 감사합니다. 당신의 응답을 통해 여러 영역에서 자신을 잘 표현하는 능력이 있음을 확인할 수 있었습니다.',
    categoryResults: {
      family: categorizedResponses.family.length > 0
        ? '가족 영역에 대한 응답을 통해 가족 간의 상호작용 패턴과 정서적 연결을 살펴볼 수 있었습니다.'
        : '가족 영역에 대한 응답이 충분하지 않습니다.',
      social: categorizedResponses.social.length > 0
        ? '사회 영역에 대한 응답을 통해 또래 관계와 사회적 상호작용에 대한 태도를 확인할 수 있었습니다.'
        : '사회 영역에 대한 응답이 충분하지 않습니다.',
      school: categorizedResponses.school.length > 0
        ? '학교 영역에 대한 응답을 통해 학습에 대한 태도와 학교 생활 적응 정도를 파악할 수 있었습니다.'
        : '학교 영역에 대한 응답이 충분하지 않습니다.',
      self: categorizedResponses.self.length > 0
        ? '자기 영역에 대한 응답을 통해 자아 인식과 정체성 형성 과정을 살펴볼 수 있었습니다.'
        : '자기 영역에 대한 응답이 충분하지 않습니다.',
    },
    categoryStatus: {
      family: categorizedResponses.family.length > 2 ? 'good' : 'needs_attention',
      social: categorizedResponses.social.length > 2 ? 'good' : 'needs_attention',
      school: categorizedResponses.school.length > 2 ? 'good' : 'needs_attention',
      self: categorizedResponses.self.length > 2 ? 'good' : 'needs_attention',
    },
    strengths: [
      '문장완성검사에 끝까지 참여하며, 주어진 과제를 성실하게 해내는 책임감과 집중력을 가지고 있습니다',
      '자신의 생각과 감정을 말이나 글로 표현할 수 있는 언어 능력과 소통 기술이 발달되어 있습니다',
      '여러 가지 상황에 대해 깊이 생각해보고 자신을 돌아볼 줄 아는 성찰 능력과 자기 이해력이 뛰어납니다',
    ],
    suggestions: [
      '자신의 감정과 생각을 더 자세히 탐색해보기',
      '다양한 관계에서 소통하는 방법 연습하기',
      '자신만의 특별한 강점 발견하기',
    ],
  };
}
