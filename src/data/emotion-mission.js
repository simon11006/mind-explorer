import { MAX_LEVEL, emotionsForLevel } from './emotion-catalog.js';
import { getEmotionAction } from './emotion-actions.js';
import { getEmotionContent } from './emotion-content.js';
import { getEmotionScene } from './emotion-scene-images.js';
import { getEmotionStory } from './emotion-stories.js';

const FAMILY_GUIDES = {
  joy: {
    setting: '운동장', settingIcon: '🏃',
    clues: ['입꼬리가 올라가고 몸에 힘이 나요.', '자꾸 한숨이 나오고 혼자 있고 싶어요.', '가슴이 답답하고 주먹에 힘이 들어가요.'],
  },
  calm: {
    setting: '우리 집', settingIcon: '🏠',
    clues: ['숨이 천천히 쉬어지고 몸의 힘이 풀려요.', '심장이 빨리 뛰고 자꾸 주변을 살펴봐요.', '몸이 들썩이고 큰 소리로 외치고 싶어요.'],
  },
  sad: {
    setting: '쉬는 시간', settingIcon: '🛝',
    clues: ['마음이 축 처지고 눈물이 날 것 같아요.', '몸이 가볍고 자꾸 웃음이 나요.', '무슨 일이 생길까 계속 살피게 돼요.'],
  },
  anger: {
    setting: '교실', settingIcon: '🏫',
    clues: ['얼굴이 뜨거워지고 몸에 힘이 꽉 들어가요.', '몸이 나른하고 하품이 나요.', '마음이 포근하고 천천히 쉬고 싶어요.'],
  },
  worry: {
    setting: '발표 시간', settingIcon: '🎤',
    clues: ['심장이 빨리 뛰고 자꾸 안 좋은 일이 떠올라요.', '어깨에 힘이 풀리고 마음이 느긋해요.', '신나는 노래를 들은 것처럼 몸이 들썩여요.'],
  },
  neutral: {
    setting: '모둠 활동', settingIcon: '🧩',
    clues: ['한 가지 생각이 자꾸 떠오르고 무엇을 할지 살펴보게 돼요.', '눈물이 나고 마음이 푹 가라앉아요.', '얼굴이 뜨거워지고 당장 따지고 싶어요.'],
  },
};

// 정답 단서는 몸속 느낌을 추측하게 하지 않고, 각 장면에서 학생이 직접
// 확인할 수 있는 표정·몸짓·행동으로 제시한다.
const SCENE_CLUES = {
  '행복해': '쪽지를 두 손에 들고 읽으며 환하게 웃고 있어요.',
  '기대돼': '눈을 반짝이고 웃으며 가방에 준비물을 챙기고 있어요.',
  '편안해': '햇빛 드는 자리에서 부드러운 얼굴로 책을 읽고 있어요.',
  '만족해': '완성한 그림 옆에서 부드럽게 웃으며 작품을 바라봐요.',
  '슬퍼': '터진 공을 안고 어깨를 축 늘어뜨린 채 눈물을 흘려요.',
  '화가 나': '무너진 블록 앞에서 얼굴을 찡그리고 두 주먹을 꽉 쥐었어요.',
  '걱정돼': '가방 속을 다시 살피며 한 손으로 머리를 감싸고 있어요.',
  '지루해': '턱을 괴고 멍한 눈으로 힘없이 앉아 있어요.',
  '궁금해': '몸을 앞으로 기울여 닫힌 상자를 뚫어지게 바라봐요.',
  '피곤해': '소파에 기대어 눈을 감고 입을 크게 벌려 하품해요.',
  '뿌듯해': '별 표시를 받은 종이를 들고 한 팔을 힘차게 올리며 웃어요.',
  '외로워': '친구들이 노는 곳에서 떨어진 벤치에 혼자 웅크려 앉아 있어요.',
  '고민돼': '두 가지 활동을 앞에 두고 턱에 손을 댄 채 번갈아 바라봐요.',
  '신나': '친구들과 뛰어놀며 한 팔을 번쩍 들고 크게 웃고 있어요.',
  '짜증나': '또 무너진 블록 앞에서 얼굴을 찡그리고 주먹에 힘을 주었어요.',
  '포근해': '따뜻한 이불 속에서 인형을 안고 가족 곁에서 눈을 감고 있어요.',
  '긴장돼': '친구들 앞에서 발표 종이를 꼭 쥐고 땀을 흘리고 있어요.',
  '즐거워': '친구들과 카드 놀이를 하며 서로 마주 보고 함께 웃어요.',
  '속상해': '망가진 작품을 손에 든 채 눈물을 흘리며 내려다봐요.',
  '무서워': '어두운 문 옆 벽에 붙어 두 손을 가슴에 모으고 있어요.',
  '평화로워': '나무에 친구들과 나란히 기대앉아 눈을 감고 웃고 있어요.',
  '억울해': '친구들이 손가락질하는 가운데 두 손을 펴 들고 놀란 얼굴을 해요.',
  '어색해': '두 친구가 떨어져 선 채, 한 명은 머리를 긁적이고 한 명은 가방끈을 만져요.',
  '설레': '여행 준비물 옆에서 두 주먹을 가슴 가까이 들고 활짝 웃어요.',
  '서운해': '떠나는 친구를 뒤로하고 팔짱을 낀 채 고개를 숙였어요.',
  '불안해': '눈썹을 내리고 두 손을 입 앞에 모은 채 몸을 움츠리고 있어요.',
  '든든해': '친구가 어깨에 손을 얹고 곁에 서자, 친구를 바라보며 살며시 웃어요.',
  '분해': '머리를 감싸고 눈썹을 찡그린 채 게임판을 노려보며 소리쳐요.',
  '집중돼': '주변을 보지 않고 작은 모형 부품을 손으로 조심히 맞추고 있어요.',
  '자랑스러워': '어깨를 펴고 완성한 작품을 친구들에게 보여 주며 활짝 웃어요.',
  '실망했어': '낮은 점수의 시험지를 들고 볼을 괸 채 입꼬리를 내렸어요.',
  '부끄러워': '얼굴이 빨개진 채 고개를 숙이고 한 손을 머리에 대고 있어요.',
  '차분해': '편한 자리에 앉아 눈을 감고 한 손을 가슴에 올려 숨을 쉬어요.',
  '답답해': '친구들 사이에서 눈썹을 찌푸리고 두 손을 펼쳐 말하고 있어요.',
  '놀라워': '거품이 솟는 실험을 보며 눈과 입을 크게 벌리고 있어요.',
  '고마워': '책을 함께 주워 준 친구를 보며 두 손을 모으고 환하게 웃어요.',
  '미안해': '흩어진 필통 앞에서 친구를 바라보며 두 손을 모으고 있어요.',
  '당황스러워': '갑자기 질문을 받고 눈을 크게 뜬 채 머리를 만지고 있어요.',
  '안정돼': '믿을 수 있는 어른 곁에서 어깨의 힘을 빼고 살며시 웃고 있어요.',
  '불공평해': '다른 친구들만 칭찬받는 모습을 보며 팔짱을 끼고 눈살을 찌푸려요.',
  '심심해': '볼을 괴고 한쪽 발을 들썩이며 빈 대기실을 둘러보고 있어요.',
  '기뻐': '선생님의 칭찬을 들으며 두 손을 모으고 밝게 웃어요.',
  '쓸쓸해': '아무도 없는 교실에 혼자 앉아 턱을 괴고 있어요.',
  '조마조마해': '무대 옆에서 두 손을 꼭 쥐고 땀을 흘리며 지켜보고 있어요.',
  '여유로워': '할 일을 마친 뒤 의자에 기대어 두 손을 머리 뒤로 하고 쉬어요.',
  '약올라': '놀리며 웃는 친구 옆에서 팔짱을 끼고 눈썹을 찌푸려요.',
  '복잡해': '떠오르는 여러 생각과 실타래 아래에서 머리를 두 손으로 감싸고 있어요.',
  '눈물나': '책상에 팔을 올리고 고개를 숙인 채 울고 있어요.',
  '그리워': '친구 사진을 손에 들고 조용히 오래 바라보고 있어요.',
  '떨려': '높은 암벽 앞에서 줄을 꼭 잡고 다리를 떨며 땀을 흘려요.',
  '망설여져': '친구들이 있는 방 문 앞에서 들어가지 못하고 멈춰 서 있어요.',
  '따뜻해': '응원 쪽지를 친구와 함께 들고 서로 바라보며 잔잔하게 웃어요.',
  '못마땅해': '쓰레기가 남은 곳에서 팔짱을 끼고 눈살을 찌푸리며 친구들을 바라봐요.',
  '질투나': '상을 받은 친구가 박수받는 모습을 보며 팔짱을 끼고 바라봐요.',
};

// 뜻이 많이 겹쳐 같은 장면의 답으로도 볼 수 있는 감정들. 서로의 오답 보기로 내지 않는다.
const SIMILAR_EMOTIONS = [
  ['행복해', '즐거워', '기뻐', '신나'],
  ['행복해', '기뻐', '고마워', '따뜻해'],
  ['행복해', '기뻐', '뿌듯해', '자랑스러워', '만족해'],
  ['기대돼', '설레', '신나'],
  ['편안해', '평화로워', '차분해', '안정돼', '여유로워', '포근해'],
  ['포근해', '따뜻해'],
  ['든든해', '안정돼', '따뜻해', '고마워'],
  ['집중돼', '차분해'],
  ['슬퍼', '속상해', '눈물나', '서운해', '실망했어'],
  ['외로워', '쓸쓸해', '심심해', '서운해'],
  ['그리워', '쓸쓸해', '외로워', '슬퍼'],
  ['화가 나', '짜증나', '약올라', '분해', '속상해'],
  ['화가 나', '억울해', '분해', '속상해', '불공평해'],
  ['짜증나', '답답해', '못마땅해', '화가 나'],
  ['분해', '실망했어', '속상해'],
  ['불공평해', '서운해', '못마땅해', '속상해'],
  ['질투나', '서운해', '속상해', '불공평해'],
  ['걱정돼', '불안해', '조마조마해', '긴장돼'],
  ['무서워', '떨려', '불안해', '긴장돼'],
  ['긴장돼', '떨려', '조마조마해'],
  ['부끄러워', '당황스러워', '속상해'],
  ['당황스러워', '긴장돼'],
  ['어색해', '긴장돼', '부끄러워'],
  ['고민돼', '망설여져', '복잡해'],
  ['망설여져', '걱정돼', '긴장돼'],
  ['지루해', '심심해', '피곤해'],
  ['궁금해', '놀라워', '집중돼'],
];

function isSimilarEmotion(a, b) {
  return SIMILAR_EMOTIONS.some((group) => group.includes(a) && group.includes(b));
}

function shuffled(values, random) {
  const output = [...values];
  for (let index = output.length - 1; index > 0; index--) {
    const target = Math.floor(random() * (index + 1));
    [output[index], output[target]] = [output[target], output[index]];
  }
  return output;
}

function labelOptions(emotion, level, random) {
  const isDistinct = (item) => item.name !== emotion.name && !isSimilarEmotion(item.name, emotion.name);
  const sameFamily = emotionsForLevel(Math.min(level + 1, MAX_LEVEL))
    .filter((item) => item.family === emotion.family && isDistinct(item));
  const others = emotionsForLevel(MAX_LEVEL)
    .filter((item) => item.family !== emotion.family && isDistinct(item));
  const alternatives = [...shuffled(sameFamily, random), ...shuffled(others, random)].slice(0, 2);
  return shuffled([emotion, ...alternatives], random);
}

export function buildEmotionMission({ emotion, level, random = Math.random }) {
  const content = getEmotionContent(emotion.name);
  const guide = FAMILY_GUIDES[emotion.family] || FAMILY_GUIDES.neutral;
  const action = getEmotionAction(emotion.name);
  const sceneClue = SCENE_CLUES[emotion.name] || guide.clues[0];
  const situation = content.examples?.[0] || content.meaning;
  const character = Number.isFinite(Number(level)) && Number(level) >= 5 ? '하윤' : '하진';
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
      { text: action.helpful, helpful: true },
      ...action.unhelpful.map((text) => ({ text, helpful: false })),
    ], random),
    skill: action.skill,
    sentence: `“${situation}, 내 마음은 ‘${emotion.name}’에 가까워.”`,
  };
}
