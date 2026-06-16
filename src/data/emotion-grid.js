// 감정 나침반 그리드 배치(순수). 감정을 분류 구역으로 묶고, 개수에 따른 밀도 티어를 정한다.
// 설계: docs/superpowers/specs/2026-06-16-emotion-compass-responsive-grid-design.md

const ZONE_ORDER = ['positive', 'neutral', 'negative'];
const ZONE_LABELS = {
  positive: '좋은 기분 😊',
  neutral: '그저 그런 🙂',
  negative: '힘든 기분 😢',
};

// 분류별 구역으로 묶는다. positive→neutral→negative 순, 빈 구역 생략.
// 구역 내부는 무드미터식 정렬(에너지 내림차순, 같으면 불쾌→유쾌). category가 없거나 모르는 값은 neutral로.
export function groupEmotionsByZone(emotions) {
  const buckets = { positive: [], neutral: [], negative: [] };
  for (const e of emotions || []) {
    const z = buckets[e && e.category] ? e.category : 'neutral';
    buckets[z].push(e);
  }
  const out = [];
  for (const z of ZONE_ORDER) {
    if (buckets[z].length === 0) continue;
    const sorted = buckets[z].slice().sort((a, b) => (b.energy - a.energy) || (a.valence - b.valence));
    out.push({ zone: z, label: ZONE_LABELS[z], emotions: sorted });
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
