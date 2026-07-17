// 감정 나침반 그리드 배치(순수). 감정을 분류 구역으로 묶고, 개수에 따른 밀도 티어를 정한다.
// 설계: docs/superpowers/specs/2026-06-16-emotion-compass-responsive-grid-design.md

export const FAMILY_ORDER = ['joy', 'calm', 'sad', 'anger', 'worry', 'neutral'];
const FAMILY_LABELS = {
  joy: '😊 기쁘고 신나는 마음',
  calm: '😌 편안하고 차분한 마음',
  sad: '😢 슬프고 외로운 마음',
  anger: '😠 화나고 답답한 마음',
  worry: '😰 걱정되고 무서운 마음',
  neutral: '🤔 그 밖의 마음',
};
export const FAMILY_TITLES = {
  joy: '기쁘고 신나는 마음',
  calm: '편안하고 차분한 마음',
  sad: '슬프고 외로운 마음',
  anger: '화나고 답답한 마음',
  worry: '걱정되고 무서운 마음',
  neutral: '그 밖의 마음',
};
// 가족별 옅은 틀 색(tint) — 카드는 고유색 유지, 틀의 옅은 가족색이 그룹을 시각적으로 표시.
const FAMILY_TINTS = {
  joy: '#FFF8E1',
  calm: '#E8F5E9',
  sad: '#E3F2FD',
  anger: '#FFEBEE',
  worry: '#EDE7F6',
  neutral: '#F3F3F3',
};

export const FAMILY_ACCENTS = {
  joy: '#F59E0B',
  calm: '#10B981',
  sad: '#3B82F6',
  anger: '#EF4444',
  worry: '#8B5CF6',
  neutral: '#64748B',
};

const FAMILY_SUMMARIES = {
  joy: '기대, 즐거움, 뿌듯함처럼 밝고 움직이는 마음',
  calm: '편안함, 안정감, 따뜻함처럼 고요하게 머무는 마음',
  sad: '속상함, 외로움, 그리움처럼 마음이 내려앉는 느낌',
  anger: '화, 답답함, 억울함처럼 힘이 강하게 올라오는 마음',
  worry: '걱정, 긴장, 두려움처럼 조심하게 되는 마음',
  neutral: '궁금함, 피곤함, 복잡함처럼 한쪽으로 정하기 어려운 마음',
};

export const FAMILY_EMOJIS = {
  joy: '😊',
  calm: '😌',
  sad: '😢',
  anger: '😠',
  worry: '😟',
  neutral: '😐',
};

// 감정 가족별로 묶는다. FAMILY_ORDER 순, 빈 가족 생략.
// 가족 내부는 무드미터식 정렬(에너지 내림차순, 같으면 불쾌→유쾌). family가 없거나 모르는 값은 neutral로.
export function groupEmotionsByFamily(emotions) {
  const buckets = { joy: [], calm: [], sad: [], anger: [], worry: [], neutral: [] };
  for (const e of emotions || []) {
    const f = buckets[e && e.family] ? e.family : 'neutral';
    buckets[f].push(e);
  }
  const out = [];
  for (const f of FAMILY_ORDER) {
    if (buckets[f].length === 0) continue;
    const sorted = buckets[f].slice().sort((a, b) => (b.energy - a.energy) || (a.valence - b.valence));
    out.push({
      family: f,
      label: FAMILY_LABELS[f],
      title: FAMILY_TITLES[f],
      tint: FAMILY_TINTS[f],
      accent: FAMILY_ACCENTS[f],
      summary: FAMILY_SUMMARIES[f],
      emoji: FAMILY_EMOJIS[f],
      emotions: sorted,
    });
  }
  return out;
}

// 감정 개수에 따른 밀도 티어(카드 크기/설명 표시를 CSS에서 조절하기 위한 클래스 키).
export function emotionGridDensityTier(count) {
  const n = Number(count) || 0;
  if (n <= 12) return 'normal';
  if (n <= 20) return 'dense';
  return 'ultra';
}
