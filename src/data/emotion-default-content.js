// AI 피드백/활동 추천 생성 실패 시 쓰는 기본(폴백) 콘텐츠. emotion-module.js의
// getDefaultActivities()/getDefaultFeedback()를 그대로 옮긴 것이다. module-level `emotions`
// 카탈로그 배열은 매개변수로 주입받는다.

export function getDefaultActivities(emotionName, emotionsCatalog) {
  const emotionObj = emotionsCatalog.find((e) => e.name === emotionName);
  const category = emotionObj ? emotionObj.category : 'neutral';

  const commonActivities = [
    { id: 'breathing', icon: '🧘', title: '호흡 운동', description: '천천히 숨을 들이마시고 내쉬는 연습을 해봐요.' },
    { id: 'gratitude', icon: '🙏', title: '감사 일기', description: '오늘 감사한 일 3가지를 생각해보세요.' },
  ];

  if (emotionName === '뿌듯해') {
    return [
      { id: 'celebration', icon: '🎉', title: '성취 축하하기', description: '해낸 일을 되돌아보며 자신을 축하해주세요.' },
      { id: 'sharing', icon: '🗣️', title: '성공 나누기', description: '친구나 가족에게 뿌듯한 일을 자랑해보세요.' },
      ...commonActivities,
    ];
  } else if (emotionName === '고민돼') {
    return [
      { id: 'pros-cons', icon: '⚖️', title: '장단점 정리하기', description: '고민되는 일의 좋은 점과 어려운 점을 정리해보세요.' },
      { id: 'advice', icon: '🤝', title: '조언 구하기', description: '믿을 만한 사람에게 조언을 구해보세요.' },
      ...commonActivities,
    ];
  } else if (emotionName === '외로워') {
    return [
      { id: 'connection', icon: '💌', title: '소통하기', description: '친구나 가족에게 안부를 물어보세요.' },
      { id: 'self-care', icon: '🤗', title: '자기 돌보기', description: '혼자만의 즐거운 시간을 만들어보세요.' },
      { id: 'sharing', icon: '✍️', title: '마음 나누기', description: '외로운 마음을 글로 적어보세요.' },
    ];
  } else if (category === 'positive') {
    return [
      { id: 'sharing', icon: '🗣️', title: '감정 나누기', description: '친구나 가족에게 오늘의 행복한 일을 이야기해보세요.' },
      { id: 'drawing', icon: '🎨', title: '그림으로 표현하기', description: '좋은 감정을 그림으로 표현해보세요.' },
      ...commonActivities,
    ];
  } else if (category === 'negative') {
    return [
      { id: 'breathing', icon: '🧘', title: '호흡 운동', description: '천천히 숨을 들이마시고 내쉬는 연습을 해봐요.' },
      { id: 'drawing', icon: '🎨', title: '감정 그리기', description: '지금의 감정을 그림으로 표현해보세요.' },
      { id: 'sharing', icon: '✍️', title: '고민 나누기', description: '고민을 글로 적어 친구들과 나눠보세요.' },
    ];
  } else {
    return [
      { id: 'breathing', icon: '🧘', title: '호흡 운동', description: '천천히 숨을 들이마시고 내쉬는 연습을 해봐요.' },
      { id: 'gratitude', icon: '🙏', title: '감사 일기', description: '오늘 감사한 일 3가지를 생각해보세요.' },
      { id: 'drawing', icon: '🎨', title: '감정 그리기', description: '지금의 감정을 그림으로 표현해보세요.' },
    ];
  }
}

export function getDefaultFeedback(emotion, intensity, emotionsCatalog) {
  const intensityNum = parseInt(intensity);
  const emotionObj = emotionsCatalog.find((e) => e.name === emotion);
  const category = emotionObj ? emotionObj.category : 'neutral';

  if (emotion === '뿌듯해') {
    const proudFeedbacks = [
      '와! 정말 멋진 일을 해내셨네요! 자신을 자랑스러워할 만해요. 😎',
      '해낸 일에 대해 뿌듯해하는 마음이 정말 좋네요! 이런 성취감을 더 많이 느껴보세요. 🌟',
      '스스로를 축하해주세요! 노력한 결과를 인정받는 기분이 어떤가요? 🎉',
    ];
    return `<p class="feedback-message">${proudFeedbacks[Math.floor(Math.random() * proudFeedbacks.length)]}</p>`;
  } else if (emotion === '고민돼') {
    const worriedFeedbacks = [
      '고민이 있다는 건 신중하게 생각하고 있다는 뜻이에요. 천천히 결정해도 괜찮아요. 🤷‍♀️',
      '어려운 선택일 때는 믿을 만한 사람과 상의해보는 것도 좋은 방법이에요. ⚖️',
      '고민되는 마음을 이해해요. 각각의 선택에 대해 차근차근 생각해보세요. 🤔',
    ];
    return `<p class="feedback-message">${worriedFeedbacks[Math.floor(Math.random() * worriedFeedbacks.length)]}</p>`;
  } else if (emotion === '외로워') {
    let lonelyFeedbacks = [];

    if (intensityNum <= 2) {
      lonelyFeedbacks = [
        '가끔 혼자인 것 같은 기분이 들어도 괜찮아요. 당신을 아끼는 사람들이 있어요. 😔',
        '외로운 마음이 들 때는 좋아하는 활동을 하거나 가까운 사람에게 연락해보세요. 💌',
      ];
    } else if (intensityNum === 3) {
      lonelyFeedbacks = [
        '외로운 마음이 많이 드는군요. 친구나 가족과 시간을 보내보는 건 어떨까요? 🤗',
        '혼자가 아니에요. 주변에 당신을 생각하는 사람들이 있답니다. 💕',
      ];
    } else {
      lonelyFeedbacks = [
        '많이 외로우시겠네요. 선생님이나 부모님께 이런 마음을 이야기해보세요. 🌈',
        '외로운 감정이 클 때는 도움을 요청하는 것이 중요해요. 혼자가 아니에요. 🤝',
      ];
    }

    return `<p class="feedback-message">${lonelyFeedbacks[Math.floor(Math.random() * lonelyFeedbacks.length)]}</p>`;
  } else if (category === 'positive') {
    const positiveFeedbacks = [
      '좋은 감정을 느껴서 기쁘네요! 이 기분을 더 오래 간직해보세요. 😊',
      '오늘 기분이 좋아서 다행이에요! 무슨 일이 있었는지 친구들과도 나눠보세요. 🌟',
      '긍정적인 마음이 하루를 더 밝게 만들어요. 오늘도 행복한 하루 보내세요! ✨',
    ];
    return `<p class="feedback-message">${positiveFeedbacks[Math.floor(Math.random() * positiveFeedbacks.length)]}</p>`;
  } else if (category === 'negative') {
    let negativeFeedbacks = [];

    if (intensityNum <= 2) {
      negativeFeedbacks = [
        '기분이 조금 안 좋아도 괜찮아요. 마음이 편안해지는 활동을 해보는 건 어떨까요? 💙',
        '가벼운 산책이나 좋아하는 음악을 들으면 기분이 나아질 수 있어요. 🎵',
        '심호흡을 몇 번 하고 좋아하는 간식을 먹으면 기분이 나아질 수 있어요. 🍪',
      ];
    } else if (intensityNum === 3) {
      negativeFeedbacks = [
        '그런 감정이 들어 많이 힘들었겠네요. 친한 친구와 이야기를 나눠보세요. 🤗',
        '감정을 글로 써보거나 그림으로 표현해보면 마음이 가벼워질 수 있어요. 📝',
        '잠시 좋아하는 활동에 집중해보면 기분 전환에 도움이 될 거예요. 🎮',
      ];
    } else {
      negativeFeedbacks = [
        '많이 힘들었겠네요. 지금은 신뢰할 수 있는 어른에게 이야기해보는 것이 도움이 될 수 있어요. 💕',
        '강한 감정이 들 때는 도움을 청하는 것도 좋은 방법이에요. 혼자가 아니에요. 🌈',
        '힘든 감정도 자연스러운 거예요. 선생님이나 부모님께 이야기해보세요. 🌟',
      ];
    }

    return `<p class="feedback-message">${negativeFeedbacks[Math.floor(Math.random() * negativeFeedbacks.length)]}</p>`;
  } else {
    const neutralFeedbacks = [
      '감정을 알아차리는 것은 정말 중요해요! 이런 감정을 어떻게 느끼는지 더 탐색해보세요. 🧭',
      '새로운 감정을 경험하는 것도 성장의 일부예요. 이 감정이 어떻게 변하는지 관찰해보세요. 🌱',
      '감정을 기록해주셔서 감사합니다. 자신의 감정에 귀 기울이는 건 아주 좋은 습관이에요! 🌟',
    ];

    return `<p class="feedback-message">${neutralFeedbacks[Math.floor(Math.random() * neutralFeedbacks.length)]}</p>`;
  }
}
