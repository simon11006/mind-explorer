// 감정 어휘 단일 출처 + 단계(level) 로직.
// 설계: docs/superpowers/specs/2026-06-15-emotion-vocabulary-learning-design.md
// 핵심 12개는 기존 emotion-module.js의 name/icon/color와 동일(과거 기록·분석 호환).
// 확장 감정은 "초등학생이 자주 느끼는 감정" 큐레이션 초안. valence(기분)/energy(에너지)는
// 무드미터식 배치용 좌표(음수=불쾌/낮음, 양수=유쾌/높음). category는 분석 호환용으로 유지.

import { EMOTION_IMAGE_SLUGS, resolveEmotionImage } from './emotion-images.js';

export const MAX_LEVEL = 8;

// 각 감정의 `family`(감정 가족)는 감정 나침반 그리드에서 묶는 기준(긍/중/부 category와는 별개의 표시용).
// 가족: joy(기쁨)·calm(편안)·sad(슬픔)·anger(분노)·worry(걱정/두려움)·neutral(그 밖).
const RAW_EMOTION_CATALOG = [
  // ── 단계 1 (10) ──
  { name: '행복해',   icon: '😊', color: '#FFD700', category: 'positive', coreOf: null, valence: 2,  energy: 1,  unlockLevel: 1, family: 'joy' },
  { name: '기대돼',   icon: '😃', color: '#FF69B4', category: 'positive', coreOf: null, valence: 2,  energy: 2,  unlockLevel: 1, family: 'joy' },
  { name: '편안해',   icon: '😌', color: '#90EE90', category: 'positive', coreOf: null, valence: 2,  energy: -1, unlockLevel: 1, family: 'calm' },
  { name: '만족해',   icon: '🙂', color: '#AED581', category: 'positive', coreOf: '편안해', valence: 2, energy: -1, unlockLevel: 1, family: 'calm' },
  { name: '슬퍼',     icon: '😢', color: '#4682B4', category: 'negative', coreOf: null, valence: -2, energy: -1, unlockLevel: 1, family: 'sad' },
  { name: '화가 나',  icon: '😠', color: '#DC143C', category: 'negative', coreOf: null, valence: -2, energy: 2,  unlockLevel: 1, family: 'anger' },
  { name: '걱정돼',   icon: '😰', color: '#708090', category: 'negative', coreOf: null, valence: -2, energy: 1,  unlockLevel: 1, family: 'worry' },
  { name: '지루해',   icon: '😑', color: '#808080', category: 'neutral',  coreOf: null, valence: -1, energy: -1, unlockLevel: 1, family: 'neutral' },
  { name: '궁금해',   icon: '🤔', color: '#9370DB', category: 'neutral',  coreOf: null, valence: 1,  energy: 1,  unlockLevel: 1, family: 'neutral' },
  { name: '피곤해',   icon: '😴', color: '#FFA07A', category: 'neutral',  coreOf: null, valence: 0,  energy: -2, unlockLevel: 1, family: 'neutral' },
  // ── 단계 2 (+7 → 17) ──
  { name: '뿌듯해',   icon: '😎', color: '#32CD32', category: 'positive', coreOf: null, valence: 2,  energy: 1,  unlockLevel: 2, family: 'joy' },
  { name: '외로워',   icon: '😔', color: '#483D8B', category: 'negative', coreOf: null, valence: -2, energy: -2, unlockLevel: 2, family: 'sad' },
  { name: '고민돼',   icon: '🤷', color: '#DAA520', category: 'neutral',  coreOf: null, valence: -1, energy: 0,  unlockLevel: 2, family: 'neutral' },
  // ── 단계 2 계속 ──
  { name: '신나',     icon: '🤩', color: '#FFB300', category: 'positive', coreOf: '행복해', valence: 2,  energy: 2,  unlockLevel: 2, family: 'joy' },
  { name: '짜증나',   icon: '😤', color: '#E9573F', category: 'negative', coreOf: '화가 나', valence: -1, energy: 2,  unlockLevel: 2, family: 'anger' },
  { name: '포근해',   icon: '🤗', color: '#C5E1A5', category: 'positive', coreOf: '편안해', valence: 2,  energy: -1, unlockLevel: 2, family: 'calm' },
  { name: '긴장돼',   icon: '😬', color: '#7E57C2', category: 'negative', coreOf: '걱정돼', valence: -1, energy: 2,  unlockLevel: 2, family: 'worry' },
  // ── 단계별 균형 재배치(2026-07-11): 1·2단계(핵심 12개 포함 17개)는 그대로 두고,
  //    3~8단계에 걸쳐 있던 37개 단어의 "단계"만 재배정했다(이름/아이콘/색/가족/
  //    coreOf/valence/energy는 전부 그대로). 3~7단계는 6가족이 정확히 1개씩만
  //    늘어나도록 맞춰서 joy만 급증하던 문제를 없앴고, 8단계에만 나머지(calm 1·
  //    sad·anger·worry 각 2개)를 몰아 마무리한다. 최종 가족별 개수는 원래와 동일한
  //    9개씩(총 54개) — 새 단어를 추가하지 않고 재배치만으로 해결했다.
  // ── 단계 3 (+6 → 23): 가족당 정확히 1개 ──
  { name: '즐거워',   icon: '😄', color: '#FFCA28', category: 'positive', coreOf: '행복해', valence: 2,  energy: 1,  unlockLevel: 3, family: 'joy' },
  { name: '속상해',   icon: '😞', color: '#5C6BC0', category: 'negative', coreOf: '슬퍼',   valence: -2, energy: 0,  unlockLevel: 3, family: 'sad' },
  { name: '무서워',   icon: '😱', color: '#7E57C2', category: 'negative', coreOf: '걱정돼', valence: -2, energy: 2,  unlockLevel: 3, family: 'worry' },
  { name: '평화로워', icon: '😇', color: '#B2DFDB', category: 'positive', coreOf: '편안해', valence: 2,  energy: -2, unlockLevel: 3, family: 'calm' },
  { name: '억울해',   icon: '😣', color: '#C62828', category: 'negative', coreOf: '화가 나', valence: -2, energy: 1,  unlockLevel: 3, family: 'anger' },
  { name: '어색해',   icon: '😐', color: '#B0BEC5', category: 'neutral',  coreOf: '고민돼', valence: -1, energy: 0,  unlockLevel: 3, family: 'neutral' },
  // ── 단계 4 (+6 → 29): 가족당 정확히 1개 ──
  { name: '설레',     icon: '😍', color: '#FF8A80', category: 'positive', coreOf: '기대돼', valence: 2,  energy: 2,  unlockLevel: 4, family: 'joy' },
  { name: '서운해',   icon: '🥺', color: '#7986CB', category: 'negative', coreOf: '슬퍼',   valence: -1, energy: -1, unlockLevel: 4, family: 'sad' },
  { name: '불안해',   icon: '😨', color: '#5E35B1', category: 'negative', coreOf: '걱정돼', valence: -2, energy: 1,  unlockLevel: 4, family: 'worry' },
  { name: '든든해',   icon: '🫶', color: '#9CCC65', category: 'positive', coreOf: '편안해', valence: 2,  energy: 0,  unlockLevel: 4, family: 'calm' },
  { name: '분해',     icon: '😡', color: '#D32F2F', category: 'negative', coreOf: '화가 나', valence: -2, energy: 2,  unlockLevel: 4, family: 'anger' },
  { name: '집중돼',   icon: '🎯', color: '#4DB6AC', category: 'neutral',  coreOf: '궁금해', valence: 1,  energy: 1,  unlockLevel: 4, family: 'neutral' },
  // ── 단계 5 (+6 → 35): 가족당 정확히 1개 ──
  { name: '자랑스러워', icon: '🥳', color: '#43A047', category: 'positive', coreOf: '뿌듯해', valence: 2, energy: 2, unlockLevel: 5, family: 'joy' },
  { name: '실망했어', icon: '😟', color: '#546E7A', category: 'negative', coreOf: '슬퍼',   valence: -2, energy: -1, unlockLevel: 5, family: 'sad' },
  { name: '부끄러워', icon: '😳', color: '#EC407A', category: 'negative', coreOf: '걱정돼', valence: -1, energy: 0,  unlockLevel: 5, family: 'worry' },
  { name: '차분해',   icon: '🧘', color: '#80CBC4', category: 'positive', coreOf: '편안해', valence: 2,  energy: -1, unlockLevel: 5, family: 'calm' },
  { name: '답답해',   icon: '😤', color: '#F4511E', category: 'negative', coreOf: '화가 나', valence: -1, energy: 1,  unlockLevel: 5, family: 'anger' },
  { name: '놀라워',   icon: '😮', color: '#FFCC80', category: 'neutral',  coreOf: '궁금해', valence: 1,  energy: 2,  unlockLevel: 5, family: 'neutral' },
  // ── 단계 6 (+6 → 41): 가족당 정확히 1개 ──
  { name: '고마워',   icon: '🥰', color: '#FFD54F', category: 'positive', coreOf: '행복해', valence: 2,  energy: 0,  unlockLevel: 6, family: 'joy' },
  { name: '미안해',   icon: '😥', color: '#78909C', category: 'negative', coreOf: '슬퍼',   valence: -1, energy: 0,  unlockLevel: 6, family: 'sad' },
  { name: '당황스러워', icon: '😵', color: '#9575CD', category: 'negative', coreOf: '걱정돼', valence: -1, energy: 1, unlockLevel: 6, family: 'worry' },
  { name: '안정돼',   icon: '🛡️', color: '#A5D6A7', category: 'positive', coreOf: '편안해', valence: 2,  energy: -1, unlockLevel: 6, family: 'calm' },
  { name: '불공평해', icon: '⚖️', color: '#C62828', category: 'negative', coreOf: '화가 나', valence: -2, energy: 1,  unlockLevel: 6, family: 'anger' },
  { name: '심심해',   icon: '😶‍🌫️', color: '#90A4AE', category: 'neutral',  coreOf: '지루해', valence: -1, energy: -1, unlockLevel: 6, family: 'neutral' },
  // ── 단계 7 (+6 → 47): 가족당 정확히 1개 — joy·neutral은 여기서 9개로 완료 ──
  { name: '기뻐',     icon: '😁', color: '#FFB74D', category: 'positive', coreOf: '행복해', valence: 2,  energy: 2,  unlockLevel: 7, family: 'joy' },
  { name: '쓸쓸해',   icon: '🌧️', color: '#3F51B5', category: 'negative', coreOf: '외로워', valence: -2, energy: -2, unlockLevel: 7, family: 'sad' },
  { name: '조마조마해', icon: '😖', color: '#7E57C2', category: 'negative', coreOf: '걱정돼', valence: -1, energy: 2, unlockLevel: 7, family: 'worry' },
  { name: '여유로워', icon: '🍃', color: '#B2DFDB', category: 'positive', coreOf: '편안해', valence: 2,  energy: -2, unlockLevel: 7, family: 'calm' },
  { name: '약올라',   icon: '😠', color: '#E53935', category: 'negative', coreOf: '화가 나', valence: -1, energy: 2,  unlockLevel: 7, family: 'anger' },
  { name: '복잡해',   icon: '🌀', color: '#78909C', category: 'neutral',  coreOf: '고민돼', valence: -1, energy: 1,  unlockLevel: 7, family: 'neutral' },
  // ── 단계 8 (+7 → 54): sad·anger·worry 각 +2, calm +1 — 여기서 전 가족 9개로 완료 ──
  { name: '눈물나',   icon: '😭', color: '#64B5F6', category: 'negative', coreOf: '슬퍼',   valence: -2, energy: -1, unlockLevel: 8, family: 'sad' },
  { name: '그리워',   icon: '💭', color: '#7986CB', category: 'negative', coreOf: '외로워', valence: -1, energy: -1, unlockLevel: 8, family: 'sad' },
  { name: '떨려',     icon: '🫨', color: '#9575CD', category: 'negative', coreOf: '걱정돼', valence: -1, energy: 2,  unlockLevel: 8, family: 'worry' },
  { name: '망설여져', icon: '🤔', color: '#7B1FA2', category: 'negative', coreOf: '걱정돼', valence: -1, energy: 0,  unlockLevel: 8, family: 'worry' },
  { name: '따뜻해',   icon: '☀️', color: '#FFE082', category: 'positive', coreOf: '편안해', valence: 2,  energy: 0,  unlockLevel: 8, family: 'calm' },
  { name: '못마땅해', icon: '🙄', color: '#BF360C', category: 'negative', coreOf: '화가 나', valence: -1, energy: 1,  unlockLevel: 8, family: 'anger' },
  { name: '질투나',   icon: '😒', color: '#8D6E63', category: 'negative', coreOf: '화가 나', valence: -1, energy: 1,  unlockLevel: 8, family: 'anger' },
];

export const EMOTION_CATALOG = RAW_EMOTION_CATALOG.map((emotion, index) => {
  const enriched = {
    ...emotion,
    imageSlug: EMOTION_IMAGE_SLUGS[index],
  };
  return {
    ...enriched,
    image: resolveEmotionImage(enriched),
  };
});

function clampLevel(level) {
  const n = parseInt(level, 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  if (n > MAX_LEVEL) return MAX_LEVEL;
  return n;
}

// 해당 단계까지 열린 감정(누적).
export function emotionsForLevel(level) {
  if (level?.initialLearningRequired) return [];
  const lvl = clampLevel(level);
  const learned = Array.isArray(level?.learnedEmotionNames) ? new Set(level.learnedEmotionNames) : null;
  return EMOTION_CATALOG.filter((emotion) => emotion.unlockLevel <= lvl || learned?.has(emotion.name));
}

// 해당 단계에서 처음 추가되는 감정만 반환한다. 1단계 준비 학습과 이후 단계별
// 새 단어 학습이 같은 규칙을 쓰도록 한 단일 출처다.
export function emotionsAtLevel(level) {
  const lvl = clampLevel(level);
  return EMOTION_CATALOG.filter((emotion) => emotion.unlockLevel === lvl);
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

const _catByName = new Map(EMOTION_CATALOG.map((e) => [e.name, e.category]));

// 감정 이름 → 'positive'|'negative'|'neutral'. 카탈로그에 없으면 neutral.
// 긍정/부정/중립 분류의 단일 출처(확장·신규 감정도 정확히 분류).
export function emotionCategoryOf(name) {
  return _catByName.get(name) || 'neutral';
}

// 특정 category에 속한 감정 이름 배열.
export function emotionNamesByCategory(category) {
  return EMOTION_CATALOG.filter((e) => e.category === category).map((e) => e.name);
}

const _familyByName = new Map(EMOTION_CATALOG.map((e) => [e.name, e.family]));

// 감정 이름 → family(joy/calm/sad/anger/worry/neutral). 카탈로그에 없으면 neutral.
export function emotionFamilyOf(name) {
  return _familyByName.get(name) || 'neutral';
}

const _iconByName = new Map(EMOTION_CATALOG.map((e) => [e.name, e.icon]));

// 감정 이름 → 카탈로그 아이콘. 카탈로그에 없으면 중립 이모지 폴백
// (classic getEmotionIcon은 기본 감정만 알아서 확장 감정이 전부 😐로 나온다).
export function emotionIconOf(name) {
  return _iconByName.get(name) || '😐';
}
