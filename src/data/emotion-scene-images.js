const LEVEL_1 = '/assets/emotion-scenes/level-1-scenes.png';
const LEVEL_2 = '/assets/emotion-scenes/level-2-scenes.png';
const LEVEL_3 = '/assets/emotion-scenes/level-3-scenes.png';
const LEVEL_4 = '/assets/emotion-scenes/level-4-scenes.png';
const LEVEL_5 = '/assets/emotion-scenes/level-5-scenes.png';
const LEVEL_6 = '/assets/emotion-scenes/level-6-scenes.png';
const LEVEL_7 = '/assets/emotion-scenes/level-7-scenes.png';
const LEVEL_8 = '/assets/emotion-scenes/level-8-scenes.png';

// 모음 그림 한 칸의 가로/세로 비율(기본은 정사각형). 화면 칸에 맞춰 늘리면 표정이 찌그러진다.
const CELL_RATIOS = {
  [LEVEL_1]: 0.8,
  [LEVEL_2]: 0.89,
  [LEVEL_8]: 0.75,
};
// 모음 그림은 칸 경계가 조금씩 달라 옆 장면이나 흰 선이 보이므로 살짝 확대해 가장자리를 가린다.
const SHEET_ZOOM = 1.05;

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
  '어색해': ['/assets/emotion-scenes/awkward.webp', 1, 1, 0, 0],
  '설레': [LEVEL_4, 3, 2, 0, 0],
  '서운해': [LEVEL_4, 3, 2, 1, 0],
  '불안해': [LEVEL_4, 3, 2, 2, 0],
  '든든해': ['/assets/emotion-scenes/reassured.webp', 1, 1, 0, 0],
  '분해': ['/assets/emotion-scenes/bitter.webp', 1, 1, 0, 0],
  '집중돼': [LEVEL_4, 3, 2, 2, 1],
  '자랑스러워': [LEVEL_5, 3, 2, 0, 0],
  '실망했어': [LEVEL_5, 3, 2, 1, 0],
  '부끄러워': [LEVEL_5, 3, 2, 2, 0],
  '차분해': [LEVEL_5, 3, 2, 0, 1],
  '답답해': [LEVEL_5, 3, 2, 1, 1],
  '놀라워': ['/assets/emotion-scenes/amazed.webp', 1, 1, 0, 0],
  '고마워': [LEVEL_6, 3, 2, 0, 0],
  '미안해': [LEVEL_6, 3, 2, 1, 0],
  '당황스러워': ['/assets/emotion-scenes/flustered.webp', 1, 1, 0, 0],
  '안정돼': ['/assets/emotion-scenes/settled.webp', 1, 1, 0, 0],
  '불공평해': [LEVEL_6, 3, 2, 1, 1],
  '심심해': ['/assets/emotion-scenes/bored-nothing-to-do.webp', 1, 1, 0, 0],
  '기뻐': [LEVEL_7, 3, 2, 0, 0],
  '쓸쓸해': [LEVEL_7, 3, 2, 1, 0],
  '조마조마해': [LEVEL_7, 3, 2, 2, 0],
  '여유로워': [LEVEL_7, 3, 2, 0, 1],
  '약올라': [LEVEL_7, 3, 2, 1, 1],
  '복잡해': ['/assets/emotion-scenes/mixed.webp', 1, 1, 0, 0],
  '눈물나': [LEVEL_8, 4, 2, 0, 0],
  '그리워': [LEVEL_8, 4, 2, 1, 0],
  '떨려': [LEVEL_8, 4, 2, 2, 0],
  '망설여져': [LEVEL_8, 4, 2, 3, 0],
  '따뜻해': ['/assets/emotion-scenes/warm.webp', 1, 1, 0, 0],
  '못마땅해': [LEVEL_8, 4, 2, 1, 1],
  '질투나': [LEVEL_8, 4, 2, 2, 1],
};

export function getEmotionScene(name) {
  const scene = SCENES[name];
  if (!scene) return null;
  const [src, columns, rows, column, row] = scene;
  const zoom = columns * rows > 1 ? SHEET_ZOOM : 1;
  const position = (index, count) => (count * zoom === 1
    ? 0
    : ((index * zoom + (zoom - 1) / 2) / (count * zoom - 1)) * 100);
  return {
    src,
    style: {
      aspectRatio: String(CELL_RATIOS[src] || 1),
      backgroundImage: `url(${src})`,
      backgroundSize: `${columns * zoom * 100}% ${rows * zoom * 100}%`,
      backgroundPosition: `${position(column, columns)}% ${position(row, rows)}%`,
    },
  };
}
