// 감정 나침반 그리드 배치(순수). 감정을 분류 구역으로 묶고, 개수에 따른 밀도 티어를 정한다.
// 설계: docs/superpowers/specs/2026-06-16-emotion-compass-responsive-grid-design.md

const FAMILY_ORDER = ['joy', 'calm', 'sad', 'anger', 'worry', 'neutral'];
const FAMILY_LABELS = {
  joy: '😊 기쁘고 신나는 마음',
  calm: '😌 편안하고 차분한 마음',
  sad: '😢 슬프고 외로운 마음',
  anger: '😠 화나고 답답한 마음',
  worry: '😰 걱정되고 무서운 마음',
  neutral: '🤔 그 밖의 마음',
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
    out.push({ family: f, label: FAMILY_LABELS[f], tint: FAMILY_TINTS[f], emotions: sorted });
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
