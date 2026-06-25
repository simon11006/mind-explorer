// HTP(집-나무-사람) 검사의 작은 순수 헬퍼 + 결과 화면용 텍스트 추출 함수들.
// htp-module.js가 갖고 있던 로직을 그대로 옮긴 것이다. window.t/window.I18n.t를 직접 읽던
// 부분은 t를 매개변수로 주입받게 변경(없으면 기본값 그대로 사용 — 기존 동작과 동일).

// 그림(base64) 데이터 길이로 "너무 단순한 그림인지" 판정. 호출부 없음(죽은 코드)이었지만
// 동작-불변 원칙에 따라 삭제하지 않고 그대로 이동+테스트로 고정.
export function analyzeDrawingComplexity(imageData) {
  try {
    const base64Data = imageData.split(',')[1];
    const dataLength = base64Data.length;

    let isTooSimple = false;
    let reason = '';

    if (dataLength < 2000) {
      isTooSimple = true;
      reason = '그린 내용이 너무 적음';
    }

    return { isTooSimple, reason, dataLength };
  } catch (error) {
    return { isTooSimple: false, reason: '분석 오류', dataLength: 0 };
  }
}

function safeTranslate(t, key, fallback) {
  if (t) {
    const translated = t(key);
    if (translated && translated !== key) {
      return translated;
    }
  }
  return fallback;
}

// getExplorerInstructions의 원본 safeT는 t() 호출을 try/catch로 감싸고 있었다(다른
// safeT들은 그렇지 않았음) — 그 차이를 그대로 보존한다.
function safeTranslateGuarded(t, key, fallback) {
  if (!t) return fallback;
  try {
    const result = t(key);
    return (result && result !== key) ? result : fallback;
  } catch (error) {
    console.warn(`번역 오류: ${key}`, error);
    return fallback;
  }
}

export function getExplorerInstructions(type, t) {
  const safeT = (key, fallback) => safeTranslateGuarded(t, key, fallback);

  const instructions = {
    house: {
      title: safeT('htp.drawing.titles.house', '🏠 첫 번째 탐험: 집 그리기'),
      instruction: safeT('htp.instructions.house.instruction', '{studentName} 마음탐험대원! 집을 그려보자!'),
      subtext: safeT('htp.instructions.house.subtext', '어떤 집이든 상관없어! 자유롭게 그려봐!'),
      guide: safeT('htp.instructions.house.guide', '🎨 그림 실력은 중요하지 않아! 마음으로 그리면 돼!'),
    },
    tree: {
      title: safeT('htp.drawing.titles.tree', '🌳 두 번째 탐험: 나무 그리기'),
      instruction: safeT('htp.instructions.tree.instruction', '이번엔 나무를 그려보자!'),
      subtext: safeT('htp.instructions.tree.subtext', '어떤 나무든 좋아! 자유롭게 그려봐!'),
      guide: safeT('htp.instructions.tree.guide', '🌿 네 마음에 떠오르는 나무를 그려보는 거야!'),
    },
    person: {
      title: safeT('htp.drawing.titles.person', '👤 세 번째 탐험: 사람 그리기'),
      instruction: safeT('htp.instructions.person.instruction', '마지막으로 사람을 그려보자!'),
      subtext: safeT('htp.instructions.person.subtext', '어떤 사람이든 좋으니까 정성껏 그려봐!'),
      guide: safeT('htp.instructions.person.guide', '✨ 실제 사람처럼 자세히 그려보는 거야!'),
    },
  };

  return instructions[type] || instructions.house;
}

// 두 문자열의 단어 기반 유사도(0~1). 공통 단어 수 * 2 / (단어 수 합).
export function calculateSimilarity(str1, str2) {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();

  const words1 = s1.split(/\s+/);
  const words2 = s2.split(/\s+/);

  const commonWords = words1.filter((word) => words2.includes(word));
  return (commonWords.length * 2) / (words1.length + words2.length);
}

// 너무 짧거나, 숫자/알파벳만 나열되거나, 같은 문자 반복, 키보드 순서 입력, 무의미한 감탄사
// 반복 등 "의미 없는 답변"으로 판단되는 패턴인지 검사.
export function isInvalidAnswer(answer) {
  if (!answer || typeof answer !== 'string') {
    return true;
  }

  const trimmedAnswer = answer.trim();

  if (trimmedAnswer.length < 2) {
    return true;
  }

  if (/^[0-9a-zA-Z\s]+$/.test(trimmedAnswer) && trimmedAnswer.length < 10) {
    if (/^[0-9]+$/.test(trimmedAnswer.replace(/\s/g, ''))) {
      return true;
    }
    if (/^[a-zA-Z]+$/.test(trimmedAnswer.replace(/\s/g, ''))) {
      return true;
    }
    if (/^[0-9a-zA-Z]*$/.test(trimmedAnswer.replace(/\s/g, '')) && !/[가-힣]/.test(trimmedAnswer)) {
      return true;
    }
  }

  if (/^(.)\1{3,}$/.test(trimmedAnswer)) {
    return true;
  }

  const keyboardPatterns = [
    'qwerty', 'asdf', 'zxcv', '1234', 'abcd',
    'ㅂㅈㄷㄱ', 'ㅁㄴㅇㄹ', 'ㅎㅗㅓㅏ',
  ];

  const lowerAnswer = trimmedAnswer.toLowerCase();
  for (const pattern of keyboardPatterns) {
    if (lowerAnswer.includes(pattern)) {
      return true;
    }
  }

  const meaninglessWords = ['ㅋ', 'ㅎ', 'ㅇ', '아', '어', '음', '으', '하'];
  if (meaninglessWords.some((word) => trimmedAnswer === word.repeat(trimmedAnswer.length / word.length))) {
    return true;
  }

  return false;
}

export function getPositiveFindings(analysisResult, t) {
  const safeT = (key, fallback) => safeTranslate(t, key, fallback);

  if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.positiveFindings
    && Array.isArray(analysisResult.comprehensive.positiveFindings)
    && analysisResult.comprehensive.positiveFindings.length > 0) {
    return analysisResult.comprehensive.positiveFindings.slice(0, 4);
  } else if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.strengths
    && Array.isArray(analysisResult.comprehensive.strengths)
    && analysisResult.comprehensive.strengths.length > 0) {
    return analysisResult.comprehensive.strengths.slice(0, 4);
  } else {
    const defaultFindings = safeT('htp.result.defaultAnalysis.positiveFindings', null);
    if (defaultFindings && Array.isArray(defaultFindings)) {
      return defaultFindings.slice(0, 4);
    }
    return [
      '차분하고 신중하게 생각한 후 행동하는 능력이 뛰어나요',
      '한 번 시작한 일은 끝까지 해내려는 끈기와 집중력이 있어요',
      '다른 사람의 감정을 세심하게 관찰하고 배려할 줄 알아요',
      '혼자만의 시간을 소중히 여기고 깊이 있는 관계를 선호해요',
    ];
  }
}

export function getChallengingFindings(analysisResult, t) {
  const safeT = (key, fallback) => safeTranslate(t, key, fallback);

  if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.challengingFindings
    && Array.isArray(analysisResult.comprehensive.challengingFindings)
    && analysisResult.comprehensive.challengingFindings.length > 0) {
    return analysisResult.comprehensive.challengingFindings.slice(0, 4);
  } else if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.developmentAreas
    && Array.isArray(analysisResult.comprehensive.developmentAreas)
    && analysisResult.comprehensive.developmentAreas.length > 0) {
    const areas = analysisResult.comprehensive.developmentAreas;
    const expanded = [...areas];

    const defaultChallenging = safeT('htp.result.defaultAnalysis.challengingFindings', null);
    const additionalAreas = defaultChallenging && Array.isArray(defaultChallenging) ? defaultChallenging : [
      '새로운 환경에 적응하는데 시간이 필요해요',
      '자신의 의견을 표현하는 것을 조금 어려워해요',
      '완벽하게 하려는 마음이 강해서 때로는 스트레스를 받아요',
      '처음 보는 사람들과 친해지는데 시간이 걸려요',
    ];

    while (expanded.length < 4) {
      for (const area of additionalAreas) {
        if (!expanded.includes(area) && expanded.length < 4) {
          expanded.push(area);
        }
      }
    }

    return expanded.slice(0, 4);
  } else {
    const defaultChallenging = safeT('htp.result.defaultAnalysis.challengingFindings', null);
    if (defaultChallenging && Array.isArray(defaultChallenging)) {
      return defaultChallenging.slice(0, 4);
    }
    return [
      '처음 만나는 사람들과 대화하는 것을 조금 어려워해요',
      '실수하는 것을 너무 걱정해서 새로운 도전을 망설일 때가 있어요',
      '자신의 의견을 표현하는 것을 조금 어려워해요',
      '완벽하게 하려는 마음이 강해서 때로는 스트레스를 받아요',
    ];
  }
}

export function getRecommendations(analysisResult, t) {
  const safeT = (key, fallback) => safeTranslate(t, key, fallback);

  if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.recommendations
    && Array.isArray(analysisResult.comprehensive.recommendations)
    && analysisResult.comprehensive.recommendations.length > 0) {
    return analysisResult.comprehensive.recommendations;
  } else {
    const defaultRecommendations = safeT('htp.result.defaultAnalysis.recommendations', null);
    if (defaultRecommendations && Array.isArray(defaultRecommendations)) {
      return defaultRecommendations;
    }
    return [
      '매일 가족에게 오늘 느낀 감정을 한 가지씩 말해보세요',
      '일주일에 한 번은 새로운 취미활동이나 놀이를 시도해보세요',
      '친구에게 먼저 말을 걸어보는 연습을 해보세요',
    ];
  }
}

export function getComprehensiveAnalysis(analysisResult, studentName, t) {
  const safeT = (key, fallback) => safeTranslate(t, key, fallback);

  let overallState = '';

  if (analysisResult && analysisResult.comprehensive) {
    overallState = analysisResult.comprehensive.overallMindState
      || analysisResult.comprehensive.analysis || '';
  }

  if (!overallState || overallState.trim() === '') {
    const defaultOverallState = safeT('htp.result.defaultAnalysis.overallMindState', null);
    if (defaultOverallState) {
      overallState = defaultOverallState;
    } else {
      overallState = `${studentName}님은 전반적으로 안정된 정서적 발달을 보이며, 집중력과 신중함이 두드러지는 특성을 나타냅니다. 개인적 성향이 강하면서도 타인에 대한 배려심을 가지고 있어 균형잡힌 성격 발달을 보여줍니다.`;
    }
  }

  overallState = overallState
    .replace(/네가/g, `${studentName}님이`)
    .replace(/너는/g, `${studentName}님은`)
    .replace(/너의/g, `${studentName}님의`);

  return `
        <div class="analysis-explanation">
            <p class="main-analysis">${overallState}</p>
        </div>
    `;
}

export function getCaptainMessage(analysisResult, studentName, t) {
  const safeT = (key, fallback) => safeTranslate(t, key, fallback);

  if (analysisResult && analysisResult.comprehensive && analysisResult.comprehensive.encouragementLetter) {
    let message = analysisResult.comprehensive.encouragementLetter;

    message = message.replace(/탐험대님께[,:]?\s*/gi, '');
    message = message.replace(/마음\s*심리\s*분석가\s*드림[,.]?\s*/gi, '');
    message = message.replace(/마음탐험대\s*대장\s*올림[,.]?\s*/gi, '');
    message = message.replace(/-\s*마음탐험대\s*대장\s*-/gi, '');
    message = message.replace(/^<p>\s*안녕하세요[,.]?\s*탐험대님[,!]?\s*/gi, '<p>');
    message = message.replace(/^안녕하세요[,.]?\s*탐험대님[,!]?\s*/gi, '');

    return message;
  }

  const defaultEncouragement = safeT('htp.result.defaultAnalysis.encouragementLetter', null);
  if (defaultEncouragement) {
    return `<p>${defaultEncouragement.replace('{name}', studentName)}</p>`;
  }

  return `
        <p>오늘 마음그림여행을 함께 떠나면서 ${studentName}님의 특별한 마음을 발견할 수 있었어요.
        ${studentName}님이 그린 세 개의 그림에는 정말 많은 이야기가 담겨 있었답니다.</p>

        <p>특히 ${studentName}님의 차분하고 신중한 모습, 그리고 다른 사람을 배려하는 따뜻한 마음이
        정말 인상적이었어요. 이런 것들은 ${studentName}님만이 가진 소중한 보물 같은 마음이에요.</p>

        <p>물론 때로는 새로운 일에 도전하는 것이 어렵게 느껴질 수도 있고,
        완벽하게 하려는 마음 때문에 힘들 때도 있을 거예요.
        하지만 그런 것들도 ${studentName}님이 더욱 멋진 사람으로 성장하기 위한 과정이랍니다.</p>

        <p>앞으로도 ${studentName}님만의 특별한 장점들을 소중히 여기면서,
        조금씩 새로운 것에 도전해보는 용기도 키워나가길 바라요.
        실수해도 괜찮고, 천천히 해도 괜찮아요. 중요한 건 ${studentName}님만의 속도로 성장해나가는 거니까요.</p>

        <p>언제든 힘들거나 궁금한 것이 있으면 주변의 가족, 선생님, 친구들에게 이야기해보세요.
        ${studentName}님 주변에는 ${studentName}님을 사랑하고 응원하는 사람들이 많이 있답니다.</p>

        <p>오늘의 마음그림여행이 ${studentName}님에게 자신을 더 잘 알아가는 특별한 시간이 되었길 바라요.
        ${studentName}님의 밝은 미래를 진심으로 응원할게요!</p>
    `;
}
