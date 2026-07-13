export const FAMILY_IMAGE = {
  joy: '/assets/emotions/joy.svg',
  calm: '/assets/emotions/calm.svg',
  sad: '/assets/emotions/sad.svg',
  anger: '/assets/emotions/anger.svg',
  worry: '/assets/emotions/worry.svg',
  neutral: '/assets/emotions/neutral.svg',
};

// RAW_EMOTION_CATALOG(emotion-catalog.js)의 배열 순서와 1:1로 대응한다(인덱스 매핑).
// 2026-07-11 단계별 균형 재배치로 카탈로그 배열 순서가 바뀌어 이 목록도 같은 순서로
// 재정렬했다 — 슬러그 자체(=이미지 파일명)는 감정 이름별로 그대로 유지된다.
export const EMOTION_IMAGE_SLUGS = [
  // 1단계
  'happy', 'expectant', 'comfortable', 'satisfied', 'sad', 'angry', 'worried', 'bored', 'curious', 'tired',
  // 2단계
  'proud', 'lonely', 'troubled', 'excited', 'irritated', 'cozy', 'tense',
  // 3단계
  'joyful', 'upset', 'scared', 'peaceful', 'wronged', 'awkward',
  // 4단계
  'flutter', 'hurt', 'anxious', 'reassured', 'furious', 'focused',
  // 5단계
  'very-proud', 'disappointed', 'shy', 'composed', 'frustrated', 'surprised',
  // 6단계
  'grateful', 'sorry', 'flustered', 'stable', 'unfair', 'idle',
  // 7단계
  'glad', 'gloomy', 'nervous', 'at-ease', 'provoked', 'mixed-up',
  // 8단계
  'tearful', 'missing', 'shaky', 'hesitant', 'warm-hearted', 'displeased', 'jealous',
];

export function emotionImagePath(slug) {
  return slug ? `/assets/emotions/${slug}.svg` : '';
}

export function resolveEmotionImage(emotion) {
  if (!emotion) return '';
  if (emotion.image) return emotion.image;
  if (emotion.imageSlug) return emotionImagePath(emotion.imageSlug);
  return FAMILY_IMAGE[emotion.family] || FAMILY_IMAGE.neutral;
}
