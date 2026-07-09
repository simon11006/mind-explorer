export const FAMILY_IMAGE = {
  joy: '/assets/emotions/joy.svg',
  calm: '/assets/emotions/calm.svg',
  sad: '/assets/emotions/sad.svg',
  anger: '/assets/emotions/anger.svg',
  worry: '/assets/emotions/worry.svg',
  neutral: '/assets/emotions/neutral.svg',
};

export const EMOTION_IMAGE_SLUGS = [
  'happy',
  'expectant',
  'comfortable',
  'satisfied',
  'sad',
  'angry',
  'worried',
  'bored',
  'curious',
  'tired',
  'proud',
  'lonely',
  'troubled',
  'excited',
  'irritated',
  'cozy',
  'tense',
  'joyful',
  'upset',
  'scared',
  'peaceful',
  'flutter',
  'hurt',
  'wronged',
  'very-proud',
  'reassured',
  'anxious',
  'disappointed',
  'shy',
  'relieved',
  'flustered',
  'grateful',
  'sorry',
  'gloomy',
  'glad',
  'energetic',
  'composed',
  'stable',
  'at-ease',
  'warm-hearted',
  'tearful',
  'empty',
  'missing',
  'furious',
  'frustrated',
  'unfair',
  'provoked',
  'heated',
  'displeased',
  'jealous',
  'nervous',
  'shaky',
  'afraid',
  'hesitant',
  'dazed',
  'awkward',
  'focused',
  'surprised',
  'idle',
  'mixed-up',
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
