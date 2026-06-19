export const INTENSITY_LEVELS = [
  { value: 1, label: '조금' },
  { value: 2, label: '약간' },
  { value: 3, label: '보통' },
  { value: 4, label: '많이' },
  { value: 5, label: '아주 많이' },
];

const INTENSITY_LABELS = {
  1: '아주 약함',
  2: '약함',
  3: '보통',
  4: '강함',
  5: '아주 강함',
};

const INTENSITY_BACKGROUND_COLORS = {
  1: '#e3f2fd',
  2: '#e8f5e9',
  3: '#fff9c4',
  4: '#ffe0b2',
  5: '#ffcdd2',
};

export function normalizeIntensity(value, fallback = 3) {
  const n = parseInt(value, 10);
  if (n >= 1 && n <= 5) {
    return n;
  }
  return fallback;
}

export function getIntensityLabel(value, translate) {
  const intensity = normalizeIntensity(value);
  if (typeof translate === 'function') {
    return translate(`emotion.intensityLevels.${intensity}`) || INTENSITY_LABELS[intensity];
  }
  return INTENSITY_LABELS[intensity];
}

export function getIntensityViewState(value, translate) {
  const intensity = normalizeIntensity(value);
  return {
    value: intensity,
    label: getIntensityLabel(intensity, translate),
    backgroundColor: INTENSITY_BACKGROUND_COLORS[intensity],
    iconSizeEm: 2 + (intensity * 0.3),
  };
}
