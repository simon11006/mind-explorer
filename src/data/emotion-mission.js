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

// 정답 단서는 몸속 느낌을 추측하게 하지 않고, 각 장면에서 학생이 직접
// 확인할 수 있는 표정·몸짓·행동으로 제시한다.
const SCENE_CLUES = {
  '행복해': '쪽지를 읽으며 환하게 웃고, 쪽지를 두 손으로 소중히 들고 있어요.',
  '기대돼': '눈을 반짝이며 가방에 준비물을 신나게 챙기고 있어요.',
  '편안해': '햇빛 드는 자리에 기대어 편안한 얼굴로 책을 읽고 있어요.',
  '만족해': '완성한 그림 옆에서 부드럽게 웃으며 작품을 바라봐요.',
  '슬퍼': '터진 공을 안고 어깨를 축 늘어뜨린 채 눈물을 흘려요.',
  '화가 나': '무너진 블록 앞에서 얼굴을 찡그리고 두 주먹을 꽉 쥐었어요.',
  '걱정돼': '가방 속을 다시 살피며 한 손으로 머리를 감싸고 있어요.',
  '지루해': '턱을 괴고 시계를 바라보며 힘없이 앉아 있어요.',
  '궁금해': '몸을 앞으로 가까이 기울여 상자 안을 자세히 살펴봐요.',
  '피곤해': '소파에 기대어 눈을 감고 입을 크게 벌려 하품해요.',
  '뿌듯해': '별 표시를 받은 종이를 들고 한 팔을 힘차게 올리며 웃어요.',
  '외로워': '친구들이 노는 곳에서 떨어진 벤치에 혼자 웅크려 앉아 있어요.',
  '고민돼': '두 가지 활동을 앞에 두고 턱에 손을 댄 채 번갈아 바라봐요.',
  '신나': '친구들과 뛰어놀며 두 팔을 들고 크게 웃고 있어요.',
  '짜증나': '또 무너진 블록 앞에서 얼굴을 찡그리고 주먹에 힘을 주었어요.',
  '포근해': '따뜻한 이불 속에서 인형을 안고 가족 곁에서 눈을 감고 있어요.',
  '긴장돼': '친구들 앞에서 발표 종이를 꼭 쥐고 땀을 흘리고 있어요.',
  '즐거워': '친구들과 카드 놀이를 하며 서로 마주 보고 함께 웃어요.',
  '속상해': '망가진 작품을 손에 든 채 눈물을 흘리며 내려다봐요.',
  '무서워': '어두운 문 앞에서 몸을 뒤로 물리고 두 손을 가슴에 모았어요.',
  '평화로워': '나무 아래에서 친구들과 편히 누워 눈을 감고 쉬고 있어요.',
  '억울해': '친구들이 손가락질하는 가운데 두 손을 펴 들고 놀란 얼굴을 해요.',
  '어색해': '두 친구가 조금 떨어져 서서 말없이 서로를 조심스럽게 바라봐요.',
  '설레': '여행 준비물 옆에서 두 주먹을 가슴 가까이 들고 활짝 웃어요.',
  '서운해': '떠나는 친구의 뒷모습을 보며 팔짱을 끼고 고개를 숙였어요.',
  '불안해': '손가락을 만지작거리며 걱정스러운 얼굴로 주위를 살펴봐요.',
  '든든해': '친구가 어깨에 손을 얹고 곁에 서자, 친구를 바라보며 다시 뛸 준비를 해요.',
  '분해': '게임판 앞에서 머리를 감싸고 눈을 꼭 감은 채 소리치고 있어요.',
  '집중돼': '주변을 보지 않고 작은 모형 부품을 손으로 조심히 맞추고 있어요.',
  '자랑스러워': '완성한 작품을 높이 들고 친구들의 박수를 받으며 활짝 웃어요.',
  '실망했어': '낮은 점수의 시험지를 들고 입꼬리를 내린 채 고개를 숙였어요.',
  '부끄러워': '얼굴이 빨개진 채 고개를 숙이고 한 손으로 얼굴을 가렸어요.',
  '차분해': '편한 자리에 앉아 눈을 감고 한 손을 가슴에 올려 숨을 쉬어요.',
  '답답해': '친구들 사이에서 눈썹을 찌푸리고 두 손을 펼쳐 말하고 있어요.',
  '놀라워': '거품이 솟는 실험을 보며 눈과 입을 크게 벌리고 바라봐요.',
  '고마워': '책을 함께 주워 준 친구를 보며 두 손을 모으고 환하게 웃어요.',
  '미안해': '흩어진 필통 앞에서 친구를 바라보며 두 손을 모으고 있어요.',
  '당황스러워': '갑자기 질문을 받고 눈을 크게 뜬 채 머리를 만지고 있어요.',
  '안정돼': '믿을 수 있는 어른이 어깨를 감싸 주자 곁에 기대어 앉아 있어요.',
  '불공평해': '다른 친구들만 칭찬받는 모습을 보며 팔짱을 끼고 눈살을 찌푸려요.',
  '심심해': '혼자 벤치에 앉아 턱을 괴고 하품하며 벽시계를 바라봐요.',
  '기뻐': '선생님의 칭찬을 들으며 두 손을 모으고 밝게 웃어요.',
  '쓸쓸해': '아무도 없는 교실에 혼자 앉아 빈자리를 바라봐요.',
  '조마조마해': '무대 뒤에서 두 손을 꼭 모으고 땀을 흘리며 차례를 기다려요.',
  '여유로워': '할 일을 마친 뒤 의자에 기대어 두 손을 머리 뒤로 하고 쉬어요.',
  '약올라': '놀리며 웃는 친구 옆에서 팔짱을 끼고 눈썹을 찌푸려요.',
  '복잡해': '여러 가지 생각 그림 사이에서 턱을 괴고 한곳을 정하지 못해요.',
  '눈물나': '친구들의 말 뒤로 고개를 숙이고 팔짱을 낀 채 눈물을 흘려요.',
  '그리워': '친구 사진을 손에 들고 조용히 오래 바라보고 있어요.',
  '떨려': '높은 암벽 앞에서 줄을 꼭 잡고 다리를 떨며 땀을 흘려요.',
  '망설여져': '친구들이 있는 방 문 앞에서 들어가지 못하고 멈춰 서 있어요.',
  '따뜻해': '응원 쪽지를 준 친구와 손을 맞잡고 함께 웃어요.',
  '못마땅해': '쓰레기가 남은 곳에서 팔짱을 끼고 친구들을 못마땅하게 바라봐요.',
  '질투나': '상을 받은 친구가 박수받는 모습을 보며 팔짱을 끼고 바라봐요.',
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
  const sceneClue = SCENE_CLUES[emotion.name] || guide.clues[0];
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
    clueOptions: shuffled([
      { text: sceneClue, correct: true },
      ...guide.clues.slice(1).map((text) => ({ text, correct: false })),
    ], random),
    labelOptions: labelOptions(emotion, level, random),
    actionOptions: shuffled([
      { text: guide.helpful, helpful: true },
      ...guide.unhelpful.map((text) => ({ text, helpful: false })),
    ], random),
    skill: guide.skill,
    sentence: `“${situation}, 내 마음은 ‘${emotion.name}’에 가까워.”`,
  };
}
