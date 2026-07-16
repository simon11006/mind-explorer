const LEVEL_1 = '/assets/emotion-scenes/level-1-scenes.png';
const LEVEL_2 = '/assets/emotion-scenes/level-2-scenes.png';
const LEVEL_3 = '/assets/emotion-scenes/level-3-scenes.png';
const LEVEL_4 = '/assets/emotion-scenes/level-4-scenes.png';
const LEVEL_5 = '/assets/emotion-scenes/level-5-scenes.png';
const LEVEL_6 = '/assets/emotion-scenes/level-6-scenes.png';
const LEVEL_7 = '/assets/emotion-scenes/level-7-scenes.png';
const LEVEL_8 = '/assets/emotion-scenes/level-8-scenes.png';

const SCENES = {
  '행복해': [LEVEL_1, 5, 2, 0, 0],
  '기대돼': [LEVEL_1, 5, 2, 1, 0],
  '편안해': [LEVEL_1, 5, 2, 2, 0],
  '만족해': [LEVEL_1, 5, 2, 3, 0],
  '슬퍼': [LEVEL_1, 5, 2, 4, 0],
  '화가 나': [LEVEL_1, 5, 2, 0, 1],
  '걱정돼': [LEVEL_1, 5, 2, 1, 1],
  '지루해': [LEVEL_1, 5, 2, 2, 1],
  '궁금해': [LEVEL_1, 5, 2, 3, 1],
  '피곤해': [LEVEL_1, 5, 2, 4, 1],
  '뿌듯해': [LEVEL_2, 4, 2, 0, 0],
  '외로워': [LEVEL_2, 4, 2, 1, 0],
  '고민돼': [LEVEL_2, 4, 2, 2, 0],
  '신나': [LEVEL_2, 4, 2, 3, 0],
  '짜증나': [LEVEL_2, 4, 2, 0, 1],
  '포근해': [LEVEL_2, 4, 2, 1, 1],
  '긴장돼': [LEVEL_2, 4, 2, 2, 1],
  '즐거워': [LEVEL_3, 3, 2, 0, 0],
  '속상해': [LEVEL_3, 3, 2, 1, 0],
  '무서워': [LEVEL_3, 3, 2, 2, 0],
  '평화로워': [LEVEL_3, 3, 2, 0, 1],
  '억울해': [LEVEL_3, 3, 2, 1, 1],
  '어색해': [LEVEL_3, 3, 2, 2, 1],
  '설레': [LEVEL_4, 3, 2, 0, 0],
  '서운해': [LEVEL_4, 3, 2, 1, 0],
  '불안해': [LEVEL_4, 3, 2, 2, 0],
  '든든해': [LEVEL_4, 3, 2, 0, 1],
  '분해': [LEVEL_4, 3, 2, 1, 1],
  '집중돼': [LEVEL_4, 3, 2, 2, 1],
  '자랑스러워': [LEVEL_5, 3, 2, 0, 0],
  '실망했어': [LEVEL_5, 3, 2, 1, 0],
  '부끄러워': [LEVEL_5, 3, 2, 2, 0],
  '차분해': [LEVEL_5, 3, 2, 0, 1],
  '답답해': [LEVEL_5, 3, 2, 1, 1],
  '놀라워': [LEVEL_5, 3, 2, 2, 1],
  '고마워': [LEVEL_6, 3, 2, 0, 0],
  '미안해': [LEVEL_6, 3, 2, 1, 0],
  '당황스러워': [LEVEL_6, 3, 2, 2, 0],
  '안정돼': [LEVEL_6, 3, 2, 0, 1],
  '불공평해': [LEVEL_6, 3, 2, 1, 1],
  '심심해': [LEVEL_6, 3, 2, 2, 1],
  '기뻐': [LEVEL_7, 3, 2, 0, 0],
  '쓸쓸해': [LEVEL_7, 3, 2, 1, 0],
  '조마조마해': [LEVEL_7, 3, 2, 2, 0],
  '여유로워': [LEVEL_7, 3, 2, 0, 1],
  '약올라': [LEVEL_7, 3, 2, 1, 1],
  '복잡해': [LEVEL_7, 3, 2, 2, 1],
  '눈물나': [LEVEL_8, 4, 2, 0, 0],
  '그리워': [LEVEL_8, 4, 2, 1, 0],
  '떨려': [LEVEL_8, 4, 2, 2, 0],
  '망설여져': [LEVEL_8, 4, 2, 3, 0],
  '따뜻해': [LEVEL_8, 4, 2, 0, 1],
  '못마땅해': [LEVEL_8, 4, 2, 1, 1],
  '질투나': [LEVEL_8, 4, 2, 2, 1],
};

export function getEmotionScene(name) {
  const scene = SCENES[name];
  if (!scene) return null;
  const [src, columns, rows, column, row] = scene;
  const x = columns === 1 ? 0 : (column / (columns - 1)) * 100;
  const y = rows === 1 ? 0 : (row / (rows - 1)) * 100;
  return {
    src,
    style: {
      backgroundImage: `url(${src})`,
      backgroundSize: `${columns * 100}% ${rows * 100}%`,
      backgroundPosition: `${x}% ${y}%`,
    },
  };
}
