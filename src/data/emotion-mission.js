import { MAX_LEVEL, emotionsForLevel } from './emotion-catalog.js';
import { getEmotionContent } from './emotion-content.js';
import { getEmotionScene } from './emotion-scene-images.js';
import { getEmotionStory } from './emotion-stories.js';

const FAMILY_GUIDES = {
  joy: {
    setting: '운동장', settingIcon: '🏃',
    clues: ['입꼬리가 올라가고 몸에 힘이 나요.', '자꾸 한숨이 나오고 혼자 있고 싶어요.', '가슴이 답답하고 주먹에 힘이 들어가요.'],
    helpful: '“나 지금 정말 기뻐! 같이 이야기하고 싶어.”라고 말해요.',
    unhelpful: ['친구가 말할 틈 없이 내 이야기만 해요.', '더 신나려고 위험한 장난을 해요.'],
    skill: '좋은 마음도 말로 나누면 기쁨이 더 오래가요.',
  },
  calm: {
    setting: '우리 집', settingIcon: '🏠',
    clues: ['숨이 천천히 쉬어지고 몸의 힘이 풀려요.', '심장이 빨리 뛰고 자꾸 주변을 살펴봐요.', '몸이 들썩이고 큰 소리로 외치고 싶어요.'],
    helpful: '“지금 마음이 편안해. 이 느낌을 잠깐 느껴볼래.”라고 생각해요.',
    unhelpful: ['괜히 바쁜 일을 찾아 마음을 흔들어요.', '다른 친구도 조용해야 한다고 화를 내요.'],
    skill: '편안한 순간을 알아두면 힘들 때 다시 찾기 쉬워요.',
  },
  sad: {
    setting: '쉬는 시간', settingIcon: '🛝',
    clues: ['마음이 축 처지고 눈물이 날 것 같아요.', '몸이 가볍고 자꾸 웃음이 나요.', '무슨 일이 생길까 계속 살피게 돼요.'],
    helpful: '“나 지금 마음이 아파. 잠깐 내 이야기를 들어줄래?”라고 말해요.',
    unhelpful: ['아무도 모르게 계속 혼자 참아요.', '속상한 마음을 다른 친구에게 화로 풀어요.'],
    skill: '슬픈 마음은 숨길 잘못이 아니에요. 믿을 수 있는 사람에게 알려도 돼요.',
  },
  anger: {
    setting: '교실', settingIcon: '🏫',
    clues: ['얼굴이 뜨거워지고 몸에 힘이 꽉 들어가요.', '몸이 나른하고 하품이 나요.', '마음이 포근하고 천천히 쉬고 싶어요.'],
    helpful: '한 번 멈추고 숨을 쉰 뒤 “나는 그 말이 싫었어.”라고 말해요.',
    unhelpful: ['바로 소리를 지르거나 물건을 던져요.', '상대도 기분 나쁘게 똑같이 놀려줘요.'],
    skill: '화는 중요한 신호예요. 다치게 하지 않고 말로 알려주는 연습이 필요해요.',
  },
  worry: {
    setting: '발표 시간', settingIcon: '🎤',
    clues: ['심장이 빨리 뛰고 자꾸 안 좋은 일이 떠올라요.', '어깨에 힘이 풀리고 마음이 느긋해요.', '신나는 노래를 들은 것처럼 몸이 들썩여요.'],
    helpful: '천천히 숨을 쉬고 “무엇을 도와주면 좋을지” 어른에게 말해요.',
    unhelpful: ['걱정되는 일을 생각하며 아무것도 시작하지 않아요.', '괜찮은 척하며 마음을 계속 숨겨요.'],
    skill: '걱정은 준비하라는 신호일 수 있어요. 작은 것 하나부터 해보면 돼요.',
  },
  neutral: {
    setting: '모둠 활동', settingIcon: '🧩',
    clues: ['한 가지 생각이 자꾸 떠오르고 무엇을 할지 살펴보게 돼요.', '눈물이 나고 마음이 푹 가라앉아요.', '얼굴이 뜨거워지고 당장 따지고 싶어요.'],
    helpful: '내 마음이 무엇을 알려주는지 잠깐 생각하고 필요한 것을 말해요.',
    unhelpful: ['아무 생각 없이 친구가 하는 대로만 해요.', '마음이 복잡해도 무조건 참아요.'],
    skill: '이런 마음도 나에게 필요한 것을 알려주는 소중한 단서예요.',
  },
};

function shuffled(values, random) {
  const output = [...values];
  for (let index = output.length - 1; index > 0; index--) {
    const target = Math.floor(random() * (index + 1));
    [output[index], output[target]] = [output[target], output[index]];
  }
  return output;
}

function labelOptions(emotion, level, random) {
  const sameFamily = emotionsForLevel(Math.min(level + 1, MAX_LEVEL))
    .filter((item) => item.name !== emotion.name && item.family === emotion.family);
  const others = emotionsForLevel(MAX_LEVEL)
    .filter((item) => item.name !== emotion.name && item.family !== emotion.family);
  const alternatives = [...shuffled(sameFamily, random), ...shuffled(others, random)].slice(0, 2);
  return shuffled([emotion, ...alternatives], random);
}

export function buildEmotionMission({ emotion, level, random = Math.random }) {
  const content = getEmotionContent(emotion.name);
  const guide = FAMILY_GUIDES[emotion.family] || FAMILY_GUIDES.neutral;
  const situation = content.examples?.[0] || content.meaning;
  const character = Number.isFinite(Number(level)) && Number(level) >= 5 ? '지우' : '하진';
  const story = getEmotionStory(emotion.name, character);
  return {
    emotion,
    scene: getEmotionScene(emotion.name),
    character,
    setting: story?.setting || guide.setting,
    settingIcon: story?.settingIcon || guide.settingIcon,
    situation,
    story: story?.lines || [situation],
    thought: `“내 마음이 왜 이러지?”`,
    meaning: content.meaning,
    clueOptions: shuffled(guide.clues.map((text, index) => ({ text, correct: index === 0 })), random),
    labelOptions: labelOptions(emotion, level, random),
    actionOptions: shuffled([
      { text: guide.helpful, helpful: true },
      ...guide.unhelpful.map((text) => ({ text, helpful: false })),
    ], random),
    skill: guide.skill,
    sentence: `“${situation}, 내 마음은 ‘${emotion.name}’에 가까워.”`,
  };
}
