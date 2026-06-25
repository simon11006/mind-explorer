// 교우관계지도 "10가지 관계 스타일" 분석의 순수 함수 + 데이터 테이블.
// relationship-module.js가 갖고 있던 로직을 그대로 옮긴 것이다(진행 상태 console.log만
// 제거 — 기능에 영향 없음). RELATIONSHIP_QUESTIONS는 relationship-module.js 여러 곳에서
// 화면 렌더링에 쓰여서 그대로 두고, analyzeRelationshipStyle은 questions를 매개변수로
// 주입받는다.

export const RELATIONSHIP_STYLES = {
  bridge_builder: {
    name: '다리건설자형',
    emoji: '🌉',
    description: '다양한 친구들과 골고루 연결되어 모두를 이어주는 특별한 능력을 가진 너!',
    abilities: [
      '서로 다른 친구들을 자연스럽게 연결해주는 뛰어난 능력',
      '누구와도 쉽게 친해질 수 있는 따뜻한 사교성',
      '갈등이 생겼을 때 중간에서 해결해주는 현명한 지혜',
      '친구들의 다양한 관심사를 파악하고 공통점을 찾아내는 통찰력',
      '어색한 분위기를 자연스럽게 풀어주는 특별한 재능',
    ],
    activities: [
      '여러 친구들이 함께하는 단체 게임 주도하기',
      '새로운 친구를 기존 친구들에게 소개하기',
      '다양한 그룹의 친구들과 어울리기',
    ],
    styleDescription: '너는 친구들 사이의 다리 역할을 하는 특별한 친구야! 서로 다른 성격의 친구들을 자연스럽게 연결해주고, 모두가 함께 어울릴 수 있게 도와주는 능력이 있어.',
    practiceMethods: [
      '이번 주에 평소 잘 안 어울렸던 친구와 함께 놀아보기',
      '쉬는 시간에 혼자 있는 친구에게 먼저 다가가 말 걸어보기',
      '서로 다른 그룹의 친구들을 함께 모아 재미있는 활동 제안하기',
    ],
    growthMethods: [
      '친구들의 관심사를 더 자세히 알아보고 공통점 찾아보기',
      '갈등이 생겼을 때 양쪽 이야기를 차분히 들어주는 연습하기',
      '새로운 친구를 사귈 때 기존 친구들과도 잘 어울릴 수 있도록 도와주기',
    ],
    goal: '이번 달에는 더 많은 친구들과 친해지고 모두가 함께 어울릴 수 있도록 도와주기',
  },
  reliable_supporter: {
    name: '든든한지지자형',
    emoji: '🛡️',
    description: '친구들에게 믿음직한 도움을 주고, 언제나 곁에서 응원해주는 든든한 너!',
    abilities: [
      '친구가 힘들 때 든든한 버팀목이 되어주는 믿음직한 능력이 있어요',
      '어려운 상황에서도 침착하게 도움을 주는 현명한 지혜를 가지고 있어요',
      '친구들의 고민을 잘 들어주고 따뜻한 조언을 해주는 마음을 가지고 있어요',
    ],
    activities: [
      '친구가 어려워하는 공부 도와주기',
      '힘든 일이 있는 친구 위로하고 응원하기',
      '친구들과 함께 문제 해결 방법 찾아보기',
    ],
    styleDescription: '너는 친구들에게 든든한 지지자가 되어주는 특별한 친구야! 어려운 일이 있을 때마다 먼저 나서서 도와주고, 친구들이 너를 믿고 의지할 수 있게 해줘.',
    practiceMethods: [
      '친구가 힘들어 보일 때 "괜찮아?" 하고 먼저 물어보기',
      '공부나 숙제에서 어려워하는 친구 도와주기',
      '친구의 고민을 끝까지 들어주고 함께 해결 방법 생각해보기',
    ],
    growthMethods: [
      '도움을 줄 때 친구의 기분도 함께 살피는 연습하기',
      '내 감정도 친구들과 나누어 더 깊은 관계 만들어보기',
      '다양한 도움 방법을 배워서 더 효과적으로 지원하기',
    ],
    goal: '이번 달에는 친구들이 힘들 때 더 든든한 버팀목이 되어주기',
  },
  creative_leader: {
    name: '창의적리더형',
    emoji: '🎨',
    description: '참신한 아이디어와 리더십으로 친구들을 이끌어가는 창의적인 너!',
    abilities: [
      '새롭고 재미있는 아이디어를 많이 생각해내는 뛰어난 창의력을 가지고 있어요',
      '친구들을 자연스럽게 이끌어가는 훌륭한 리더십을 발휘할 수 있어요',
      '어려운 상황도 재미있게 바꿔버리는 긍정적인 에너지를 가지고 있어요',
    ],
    activities: [
      '새로운 놀이나 게임 만들어서 친구들과 함께하기',
      '반 활동이나 프로젝트에서 아이디어 제안하기',
      '친구들과 함께 창의적인 작품이나 발표 준비하기',
    ],
    styleDescription: '너는 항상 새로운 아이디어로 가득한 창의적인 리더야! 친구들이 생각하지 못한 재미있는 것들을 제안하고, 모두가 즐겁게 참여할 수 있도록 이끌어가는 능력이 있어.',
    practiceMethods: [
      '이번 주에 친구들과 함께 할 새로운 놀이 하나 제안해보기',
      '수업 시간에 창의적인 아이디어나 의견 적극적으로 발표하기',
      '친구들의 의견도 잘 들으면서 함께 더 좋은 아이디어 만들어보기',
    ],
    growthMethods: [
      '다른 친구들의 아이디어도 존중하고 함께 발전시키는 연습하기',
      '리더 역할을 할 때 모든 친구들이 참여할 수 있도록 배려하기',
      '실패해도 괜찮다는 마음으로 더 도전적인 아이디어 시도해보기',
    ],
    goal: '이번 달에는 친구들과 함께 새롭고 창의적인 활동 하나 성공시키기',
  },
  warm_friend: {
    name: '따뜻한친구형',
    emoji: '🤗',
    description: '깊은 신뢰관계를 소중히 여기고, 진심 어린 마음으로 친구를 대하는 따뜻한 너!',
    abilities: [
      '친구의 마음을 깊이 이해하고 공감해주는 따뜻한 마음을 가지고 있어요',
      '진실한 마음으로 친구와 깊은 관계를 만드는 특별한 능력이 있어요',
      '친구의 작은 변화도 알아차리고 관심을 보여주는 세심한 마음을 가지고 있어요',
    ],
    activities: [
      '친구와 깊은 이야기 나누며 마음 나누기',
      '친구의 특별한 날 기억해서 축하해주기',
      '친구가 좋아하는 것들을 함께 즐기기',
    ],
    styleDescription: '너는 친구들에게 따뜻한 마음을 전해주는 특별한 친구야! 많은 친구보다는 진짜 마음을 나눌 수 있는 소중한 친구들과 깊고 의미 있는 관계를 만들어가는 것을 좋아해.',
    practiceMethods: [
      '친구와 둘이서 조용히 마음 깊은 이야기 나누는 시간 가져보기',
      '친구의 고민이나 걱정을 진심으로 들어주고 함께 생각해보기',
      '친구가 좋아하는 것이나 특별한 날을 기억해서 챙겨주기',
    ],
    growthMethods: [
      '새로운 친구들에게도 마음을 열고 따뜻함을 나누어보기',
      '친구의 다양한 면을 이해하려고 노력하기',
      '내 마음도 친구들과 더 솔직하게 나누어보기',
    ],
    goal: '이번 달에는 소중한 친구들과 더 깊고 진실한 우정 만들어가기',
  },
  growing_sprout: {
    name: '성장하는새싹형',
    emoji: '🌱',
    description: '매일매일 조금씩 성장하며, 친구 관계도 점점 더 좋아지고 있는 발전하는 너!',
    abilities: [
      '어제보다 오늘 더 나은 모습으로 성장하는 꾸준한 마음을 가지고 있어요',
      '새로운 것을 배우고 시도하는 용기있는 마음을 가지고 있어요',
      '실수해도 포기하지 않고 계속 도전하는 강한 끈기를 가지고 있어요',
    ],
    activities: [
      '새로운 친구에게 용기내어 먼저 말 걸어보기',
      '친구들과 함께 새로운 것 배우고 도전해보기',
      '어려웠던 일도 친구들과 함께 해결해보기',
    ],
    styleDescription: '너는 매일매일 조금씩 성장하고 있는 멋진 새싹 같은 친구야! 친구 관계에서도 처음엔 어색했던 것들이 점점 자연스러워지고, 더 많은 친구들과 가까워지고 있어.',
    practiceMethods: [
      '이번 주에 평소보다 한 명 더 많은 친구와 이야기해보기',
      '친구들 앞에서 내 의견을 용기내어 말해보기',
      '어려운 일이 있어도 친구들과 함께 해결하려고 노력해보기',
    ],
    growthMethods: [
      '작은 성공경험들을 기억해두고 자신감 키우기',
      '친구들의 좋은 점들을 배워서 나도 따라해보기',
      '실수하거나 실패해도 괜찮다는 마음으로 계속 도전하기',
    ],
    goal: '이번 달이 끝날 때 "나 정말 많이 성장했구나!"라고 뿌듯해하기',
  },
  cheerful_companion: {
    name: '유쾌한동반자형',
    emoji: '🎪',
    description: '재미있는 활동의 중심이 되어 친구들에게 즐거움을 선사하는 유쾌한 너!',
    abilities: [
      '어떤 상황도 재미있게 만드는 뛰어난 유머 감각을 가지고 있어요',
      '친구들을 웃게 만들고 즐겁게 해주는 밝은 에너지를 가지고 있어요',
      '지루한 일도 신나는 놀이로 바꿔버리는 특별한 창의력을 가지고 있어요',
    ],
    activities: [
      '친구들과 함께 재미있는 게임이나 놀이하기',
      '웃긴 이야기나 농담으로 친구들 웃게 만들기',
      '심심할 때 재미있는 활동 제안하기',
    ],
    styleDescription: '너는 친구들에게 즐거움을 선사하는 유쾌한 동반자야! 네가 있으면 어떤 일도 재미있어지고, 친구들이 항상 웃음이 끊이지 않게 해주는 특별한 능력이 있어.',
    practiceMethods: [
      '쉬는 시간에 친구들과 함께 할 수 있는 재미있는 놀이 제안하기',
      '친구가 기분이 안 좋을 때 웃을 수 있도록 도와주기',
      '수업이나 활동이 지루할 때 재미있게 참여할 수 있는 방법 생각해보기',
    ],
    growthMethods: [
      '재미있게 하면서도 친구들의 기분을 배려하는 연습하기',
      '때와 장소를 생각해서 적절한 유머 사용하기',
      '친구들의 다양한 재미 포인트를 파악해서 모두가 즐길 수 있게 하기',
    ],
    goal: '이번 달에는 친구들과 함께 더 많이 웃고 즐거운 시간 보내기',
  },
  quiet_sage: {
    name: '조용한현자형',
    emoji: '🦉',
    description: '깊이 있는 관찰과 지혜로운 조언으로 친구들에게 도움을 주는 현명한 너!',
    abilities: [
      '상황을 차분히 관찰하고 분석하는 뛰어난 통찰력을 가지고 있어요',
      '친구들의 고민을 깊이 생각해서 좋은 조언해주는 현명한 지혜를 가지고 있어요',
      '말은 적지만 정말 필요할 때 도움이 되는 말을 하는 특별한 능력이 있어요',
    ],
    activities: [
      '친구의 고민을 차분히 들어주고 함께 생각해보기',
      '어려운 문제가 생겼을 때 해결 방법 찾아주기',
      '친구들이 놓친 중요한 것들을 알려주기',
    ],
    styleDescription: '너는 조용하지만 정말 현명한 친구야! 평소에는 말이 많지 않지만, 친구들이 정말 도움이 필요할 때 가장 좋은 조언과 지혜를 나누어주는 특별한 능력이 있어.',
    practiceMethods: [
      '친구가 고민이 있을 때 끝까지 들어주고 함께 생각해보기',
      '평소에 친구들을 잘 관찰해서 도움이 필요한 순간 알아채기',
      '내가 알고 있는 좋은 방법이나 정보를 친구들과 나누어주기',
    ],
    growthMethods: [
      '조금 더 적극적으로 친구들과 대화에 참여해보기',
      '내 생각이나 의견도 친구들과 더 많이 나누어보기',
      '친구들의 다양한 관심사에 대해서도 알아보고 이야기해보기',
    ],
    goal: '이번 달에는 친구들에게 더 도움이 되는 지혜로운 조언 해주기',
  },
  active_explorer: {
    name: '활발한탐험가형',
    emoji: '🏃‍♀️',
    description: '새로운 시도와 모험을 좋아하며, 친구들과 함께 다양한 경험을 만들어가는 활발한 너!',
    abilities: [
      '새로운 것에 대한 뛰어난 호기심과 도전 정신을 가지고 있어요',
      '친구들을 이끌고 재미있는 모험을 만들어가는 훌륭한 리더십을 발휘할 수 있어요',
      '활발한 에너지로 친구들에게 활력을 주는 특별한 능력이 있어요',
    ],
    activities: [
      '친구들과 함께 새로운 놀이나 활동 시도해보기',
      '교실 밖에서 친구들과 다양한 경험하기',
      '체육 활동이나 신체를 사용하는 게임 주도하기',
    ],
    styleDescription: '너는 언제나 활기차고 모험심이 가득한 탐험가야! 새로운 것을 시도하는 것을 좋아하고, 친구들과 함께 다양하고 재미있는 경험을 만들어가는 것을 즐겨해.',
    practiceMethods: [
      '이번 주에 친구들과 함께 해보지 않았던 새로운 놀이 시도해보기',
      '체육 시간이나 쉬는 시간에 친구들과 활발한 활동하기',
      '친구들에게 새로운 경험이나 모험을 제안해보기',
    ],
    growthMethods: [
      '새로운 시도를 할 때 친구들의 안전도 함께 생각하기',
      '모든 친구들이 함께 참여할 수 있는 활동 계획하기',
      '실패하거나 어려워도 포기하지 않고 다른 방법 찾아보기',
    ],
    goal: '이번 달에는 친구들과 함께 새롭고 신나는 경험 만들어보기',
  },
  caring_angel: {
    name: '배려깊은천사형',
    emoji: '😇',
    description: '세심한 관심과 도움으로 친구들을 보살펴주는 배려 깊은 너!',
    abilities: [
      '친구들의 작은 변화나 어려움도 알아채는 세심한 마음을 가지고 있어요',
      '다른 사람을 먼저 생각하고 배려하는 따뜻한 마음을 가지고 있어요',
      '친구가 필요로 하는 것을 미리 준비해주는 뛰어난 준비성을 가지고 있어요',
    ],
    activities: [
      '친구가 필요한 것이 있을 때 미리 챙겨주기',
      '아픈 친구나 힘든 친구 보살펴주기',
      '친구들이 편안하고 행복할 수 있도록 도와주기',
    ],
    styleDescription: '너는 친구들을 보살펴주는 천사 같은 친구야! 친구들의 작은 변화도 놓치지 않고 알아채서, 항상 필요한 도움을 제때 제공해주는 특별한 능력이 있어.',
    practiceMethods: [
      '친구가 준비물을 깜빡했을 때 나누어주기',
      '친구의 기분이 안 좋아 보일 때 따뜻하게 위로해주기',
      '친구들이 어려워하는 일이 있을 때 먼저 나서서 도와주기',
    ],
    growthMethods: [
      '배려할 때 친구의 기분도 함께 생각해서 도움주기',
      '나 자신도 소중히 여기면서 친구들과 균형잡힌 관계 만들기',
      '다양한 방법으로 친구들을 도울 수 있는 방법 배워보기',
    ],
    goal: '이번 달에는 친구들을 더 세심하게 배려하고 도와주기',
  },
  balanced_harmonizer: {
    name: '균형잡힌조화자형',
    emoji: '⚖️',
    description: '상황에 맞는 유연한 대응으로 친구들 사이의 조화를 이루어가는 균형잡힌 너!',
    abilities: [
      '상황에 따라 적절하게 행동할 수 있는 뛰어난 유연성을 가지고 있어요',
      '친구들 사이의 갈등을 중재하고 조화를 만드는 특별한 능력이 있어요',
      '모든 친구들의 의견을 듣고 균형잡힌 해결책을 찾는 현명한 지혜를 가지고 있어요',
    ],
    activities: [
      '친구들 사이에 갈등이 있을 때 중간에서 조율하기',
      '모든 친구들이 공평하게 참여할 수 있는 활동 계획하기',
      '다양한 의견들을 조합해서 더 좋은 아이디어 만들기',
    ],
    styleDescription: '너는 친구들 사이의 균형을 잡아주는 조화자야! 어떤 상황에서든 모든 친구들을 배려하면서도 가장 좋은 해결책을 찾아내는 특별한 능력이 있어.',
    practiceMethods: [
      '친구들 사이에 의견이 다를 때 양쪽 이야기를 모두 들어보기',
      '모든 친구들이 참여할 수 있는 공평한 방법 제안하기',
      '갈등이 생겼을 때 감정적이 되지 않고 차분히 해결하기',
    ],
    growthMethods: [
      '더 많은 상황에서 조화를 이루는 방법 배워보기',
      '내 의견도 적절히 표현하면서 균형 잡힌 관계 만들기',
      '다양한 친구들의 특성을 이해하고 맞춤형 소통하기',
    ],
    goal: '이번 달에는 모든 친구들과 균형 있고 조화로운 관계 만들어가기',
  },
};

// choices: { [questionId]: selectedFriend[] }, questions: relationship-module.js의 RELATIONSHIP_QUESTIONS
export function analyzeRelationshipStyle(choices, questions) {
  if (!choices || Object.keys(choices).length === 0) {
    return 'balanced_harmonizer';
  }

  const styleScores = {
    bridge_builder: 0,
    reliable_supporter: 0,
    creative_leader: 0,
    warm_friend: 0,
    growing_sprout: 0,
    cheerful_companion: 0,
    quiet_sage: 0,
    active_explorer: 0,
    caring_angel: 0,
    balanced_harmonizer: 0,
  };

  let totalSelections = 0;
  const uniqueFriends = new Set();
  const categoryDistribution = {
    academic: 0,
    social: 0,
    emotional: 0,
  };

  Object.entries(choices).forEach(([questionId, selectedFriends]) => {
    const question = questions.find((q) => q.id === questionId);
    if (!question || !selectedFriends) return;

    const selectionCount = selectedFriends.length;
    totalSelections += selectionCount;

    selectedFriends.forEach((friend) => uniqueFriends.add(friend.id || friend.name));

    if (question.category) {
      categoryDistribution[question.category] += selectionCount;
    }

    switch (questionId) {
      case 'study':
        if (selectionCount >= 4) {
          styleScores.reliable_supporter += 3;
          styleScores.bridge_builder += 2;
        }
        if (selectionCount <= 2) {
          styleScores.warm_friend += 2;
          styleScores.quiet_sage += 1;
        }
        break;

      case 'play':
        if (selectionCount >= 4) {
          styleScores.cheerful_companion += 3;
          styleScores.active_explorer += 2;
        }
        if (selectionCount >= 3) {
          styleScores.creative_leader += 2;
        }
        break;

      case 'support':
        if (selectionCount <= 2) {
          styleScores.warm_friend += 3;
          styleScores.quiet_sage += 1;
        }
        if (selectionCount >= 3) {
          styleScores.caring_angel += 2;
          styleScores.reliable_supporter += 2;
        }
        break;

      case 'leader':
        if (selectionCount >= 3) {
          styleScores.creative_leader += 3;
          styleScores.bridge_builder += 2;
        }
        if (selectionCount <= 1) {
          styleScores.growing_sprout += 2;
        }
        break;

      case 'creative':
        if (selectionCount >= 3) {
          styleScores.creative_leader += 3;
          styleScores.active_explorer += 2;
        }
        if (selectionCount <= 2) {
          styleScores.quiet_sage += 2;
        }
        break;

      case 'kind':
        if (selectionCount >= 4) {
          styleScores.caring_angel += 3;
          styleScores.bridge_builder += 2;
        }
        if (selectionCount <= 2) {
          styleScores.warm_friend += 2;
        }
        break;
    }
  });

  const uniqueFriendCount = uniqueFriends.size;
  const averageSelectionsPerQuestion = totalSelections / Object.keys(choices).length;

  if (uniqueFriendCount >= 15) {
    styleScores.bridge_builder += 4;
    styleScores.active_explorer += 2;
  } else if (uniqueFriendCount >= 10) {
    styleScores.cheerful_companion += 2;
    styleScores.balanced_harmonizer += 3;
  } else if (uniqueFriendCount <= 6) {
    styleScores.warm_friend += 3;
    styleScores.quiet_sage += 2;
  }

  if (averageSelectionsPerQuestion >= 4) {
    styleScores.bridge_builder += 2;
    styleScores.cheerful_companion += 2;
  } else if (averageSelectionsPerQuestion <= 2) {
    styleScores.growing_sprout += 3;
    styleScores.quiet_sage += 2;
  }

  const maxCategory = Object.keys(categoryDistribution).reduce(
    (a, b) => (categoryDistribution[a] > categoryDistribution[b] ? a : b),
  );

  switch (maxCategory) {
    case 'academic':
      styleScores.reliable_supporter += 2;
      styleScores.quiet_sage += 1;
      break;
    case 'social':
      styleScores.cheerful_companion += 2;
      styleScores.active_explorer += 1;
      break;
    case 'emotional':
      styleScores.caring_angel += 2;
      styleScores.warm_friend += 1;
      break;
  }

  const categoryValues = Object.values(categoryDistribution);
  const isBalanced = Math.max(...categoryValues) - Math.min(...categoryValues) <= 2;
  if (isBalanced) {
    styleScores.balanced_harmonizer += 3;
  }

  if (totalSelections < 12 || uniqueFriendCount < 8) {
    styleScores.growing_sprout += 2;
  }

  const maxScore = Math.max(...Object.values(styleScores));
  const topStyles = Object.entries(styleScores)
    .filter(([, score]) => score === maxScore)
    .map(([style]) => style);

  if (topStyles.length > 1) {
    const priority = [
      'bridge_builder', 'balanced_harmonizer', 'cheerful_companion',
      'caring_angel', 'reliable_supporter', 'creative_leader',
      'warm_friend', 'active_explorer', 'quiet_sage', 'growing_sprout',
    ];

    for (const style of priority) {
      if (topStyles.includes(style)) {
        return style;
      }
    }
  }

  return topStyles[0] || 'balanced_harmonizer';
}

export function getRelationshipStyleData(styleKey) {
  return RELATIONSHIP_STYLES[styleKey] || RELATIONSHIP_STYLES.balanced_harmonizer;
}
