// 교우관계지도 6개 주제별 친구 선택 문항(사회측정법 기반). relationship-module.js의
// RELATIONSHIP_QUESTIONS 배열을 그대로 옮긴 것.
export const RELATIONSHIP_QUESTIONS = [
  {
    id: 'study',
    title: '공부할 때 도움이 되는 친구',
    description: '숙제나 공부를 할 때 도움을 주거나 설명을 잘 해주는 친구를 선택해주세요. (최대 2명)',
    instruction: '공부할 때 도움이 되고 함께 하면 좋을 친구들을 골라보세요!',
    maxSelections: 2,
    icon: '📚',
    category: 'academic',
  },
  {
    id: 'play',
    title: '재미있게 놀 수 있는 친구',
    description: '쉬는 시간이나 방과 후에 재미있는 놀이나 게임을 함께 할 수 있는 친구를 선택해주세요. (최대 3명)',
    instruction: '놀 때 재미있고 즐거운 시간을 보낼 수 있는 친구들을 골라보세요!',
    maxSelections: 3,
    icon: '🎮',
    category: 'social',
  },
  {
    id: 'support',
    title: '믿을 수 있고 도움을 주는 친구',
    description: '어려운 일이 있을 때 나를 도와주거나 위로해주는 친구를 선택해주세요. (최대 2명)',
    instruction: '믿을 만하고 언제든 도움을 받을 수 있는 친구들을 골라보세요!',
    maxSelections: 2,
    icon: '💪',
    category: 'support',
  },
  {
    id: 'leader',
    title: '리더십이 있는 친구',
    description: '리더십이 있고 우리 반을 잘 이끌어갈 수 있는 친구를 선택해주세요. (최대 2명)',
    instruction: '리더십이 있고 반을 잘 이끌어갈 수 있는 친구를 골라보세요!',
    maxSelections: 2,
    icon: '👑',
    category: 'leadership',
  },
  {
    id: 'trust',
    title: '비밀을 털어놓고 싶은 친구',
    description: '개인적인 이야기나 비밀을 털어놓고 싶은 친구 2명을 선택해주세요',
    instruction: '마음을 편하게 털어놓을 수 있는 믿음직한 친구들을 골라보세요!',
    maxSelections: 2,
    icon: '🤝',
    category: 'intimacy',
  },
  {
    id: 'avoid',
    // 2026-09-10: '함께 하기 어려운 친구'에서 문구를 바꿨다. '어렵다'는 능력·상황에 대한
    // 객관적 판단을 묻는 말이라, 특수학급 학생처럼 실제로 함께 활동하기 어려운 친구가
    // 또래 거부로 잘못 집계됐다. 재려는 것은 정서적 거부(누구를 싫어하는가)이므로
    // 의지·선호를 묻는 '같이 놀고 싶지 않은'으로 바꾼다(사회측정법의 표준 부정 지목 형태).
    // 2번 문항 '재미있게 놀 수 있는 친구'와 같은 기준(놀이)의 짝이 되어, 사회적 선호도를
    // 같은 잣대로 계산할 수 있다.
    title: '같이 놀고 싶지 않은 친구',
    description: '쉬는 시간이나 모둠 활동에서 같이 지내고 싶지 않은 친구가 있다면 골라주세요 (고르지 않아도 괜찮아요)',
    instruction: '솔직하게 답해주세요. 이 정보는 선생님이 더 좋은 학급 환경을 만드는 데 도움이 됩니다.',
    maxSelections: 2,
    icon: '😔',
    category: 'negative',
    optional: false,
  },
];
