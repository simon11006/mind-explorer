// 감정 어휘 단일 출처 + 단계(level) 로직.
// 설계: docs/superpowers/specs/2026-06-15-emotion-vocabulary-learning-design.md
// 핵심 12개는 기존 emotion-module.js의 name/icon/color와 동일(과거 기록·분석 호환).
// 확장 15개는 "초등학생이 자주 느끼는 감정" 큐레이션 초안. valence(기분)/energy(에너지)는
// 무드미터식 배치용 좌표(음수=불쾌/낮음, 양수=유쾌/높음). category는 분석 호환용으로 유지.

export const MAX_LEVEL = 8;

export const EMOTION_CATALOG = [
  // 단계 1 — 기본 핵심 9
  { name: '행복해',   icon: '😊', color: '#FFD700', category: 'positive', coreOf: null, valence: 2,  energy: 1,  unlockLevel: 1 },
  { name: '편안해',   icon: '😌', color: '#90EE90', category: 'positive', coreOf: null, valence: 2,  energy: -1, unlockLevel: 1 },
  { name: '기대돼',   icon: '😃', color: '#FF69B4', category: 'positive', coreOf: null, valence: 2,  energy: 2,  unlockLevel: 1 },
  { name: '지루해',   icon: '😑', color: '#808080', category: 'neutral',  coreOf: null, valence: -1, energy: -1, unlockLevel: 1 },
  { name: '궁금해',   icon: '🤔', color: '#9370DB', category: 'neutral',  coreOf: null, valence: 1,  energy: 1,  unlockLevel: 1 },
  { name: '피곤해',   icon: '😴', color: '#FFA07A', category: 'neutral',  coreOf: null, valence: 0,  energy: -2, unlockLevel: 1 },
  { name: '슬퍼',     icon: '😢', color: '#4682B4', category: 'negative', coreOf: null, valence: -2, energy: -1, unlockLevel: 1 },
  { name: '화가 나',  icon: '😠', color: '#DC143C', category: 'negative', coreOf: null, valence: -2, energy: 2,  unlockLevel: 1 },
  { name: '걱정돼',   icon: '😰', color: '#708090', category: 'negative', coreOf: null, valence: -2, energy: 1,  unlockLevel: 1 },
  // 단계 2 — 핵심 3
  { name: '뿌듯해',   icon: '😎', color: '#32CD32', category: 'positive', coreOf: null, valence: 2,  energy: 1,  unlockLevel: 2 },
  { name: '고민돼',   icon: '🤷', color: '#DAA520', category: 'neutral',  coreOf: null, valence: -1, energy: 0,  unlockLevel: 2 },
  { name: '외로워',   icon: '😔', color: '#483D8B', category: 'negative', coreOf: null, valence: -2, energy: -2, unlockLevel: 2 },
  // 단계 3
  { name: '짜증나',   icon: '😤', color: '#E9573F', category: 'negative', coreOf: '화가 나', valence: -1, energy: 2,  unlockLevel: 3 },
  { name: '신나',     icon: '🤩', color: '#FFB300', category: 'positive', coreOf: '행복해',   valence: 2,  energy: 2,  unlockLevel: 3 },
  // 단계 4
  { name: '속상해',   icon: '😞', color: '#5C6BC0', category: 'negative', coreOf: '슬퍼',     valence: -2, energy: 0,  unlockLevel: 4 },
  { name: '즐거워',   icon: '😄', color: '#FFCA28', category: 'positive', coreOf: '행복해',   valence: 2,  energy: 1,  unlockLevel: 4 },
  // 단계 5
  { name: '긴장돼',   icon: '😬', color: '#7E57C2', category: 'negative', coreOf: '걱정돼',   valence: -1, energy: 2,  unlockLevel: 5 },
  { name: '설레',     icon: '😍', color: '#FF8A80', category: 'positive', coreOf: '기대돼',   valence: 2,  energy: 2,  unlockLevel: 5 },
  // 단계 6
  { name: '서운해',   icon: '🥺', color: '#7986CB', category: 'negative', coreOf: '슬퍼',     valence: -1, energy: -1, unlockLevel: 6 },
  { name: '억울해',   icon: '😣', color: '#C62828', category: 'negative', coreOf: '화가 나',   valence: -2, energy: 1,  unlockLevel: 6 },
  { name: '자랑스러워', icon: '🥳', color: '#43A047', category: 'positive', coreOf: '뿌듯해', valence: 2,  energy: 2,  unlockLevel: 6 },
  // 단계 7
  { name: '실망했어', icon: '😟', color: '#546E7A', category: 'negative', coreOf: '슬퍼',     valence: -2, energy: -1, unlockLevel: 7 },
  { name: '불안해',   icon: '😨', color: '#5E35B1', category: 'negative', coreOf: '걱정돼',   valence: -2, energy: 1,  unlockLevel: 7 },
  { name: '부끄러워', icon: '😳', color: '#EC407A', category: 'negative', coreOf: '걱정돼',   valence: -1, energy: 0,  unlockLevel: 7 },
  // 단계 8
  { name: '미안해',   icon: '😥', color: '#78909C', category: 'negative', coreOf: '슬퍼',     valence: -1, energy: 0,  unlockLevel: 8 },
  { name: '고마워',   icon: '🥰', color: '#FFD54F', category: 'positive', coreOf: '행복해',   valence: 2,  energy: 0,  unlockLevel: 8 },
  { name: '쓸쓸해',   icon: '🌧️', color: '#3F51B5', category: 'negative', coreOf: '외로워',   valence: -2, energy: -2, unlockLevel: 8 },
];

function clampLevel(level) {
  const n = parseInt(level, 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  if (n > MAX_LEVEL) return MAX_LEVEL;
  return n;
}

// 해당 단계까지 열린 감정(누적).
export function emotionsForLevel(level) {
  const lvl = clampLevel(level);
  return EMOTION_CATALOG.filter((e) => e.unlockLevel <= lvl);
}

// 다음 단계(level+1)에서 새로 등장하는 감정(감정 학습하기가 가르칠 대상). 최고 단계면 빈 배열.
export function nextLevelEmotions(level) {
  const lvl = clampLevel(level);
  if (lvl >= MAX_LEVEL) return [];
  return EMOTION_CATALOG.filter((e) => e.unlockLevel === lvl + 1);
}

// 학년 기본 단계: 3·4학년 → 1(9개), 5·6학년 → 2(12개), 그 외 → 1(보수적).
export function getDefaultLevel(grade) {
  const g = parseInt(grade, 10);
  if (g === 3 || g === 4) return 1;
  if (g === 5 || g === 6) return 2;
  return 1;
}
