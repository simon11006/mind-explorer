import { classifyEmotionRecord, EMOTION_QUADRANTS } from './emotion-analysis-v2.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function buildStudentEmotionQuadrant(records = []) {
  const counts = Object.fromEntries(EMOTION_QUADRANTS.map(({ id }) => [id, 0]));
  const occupied = new Map();

  const points = records.flatMap((raw, index) => {
    const record = classifyEmotionRecord(raw);
    if (!record) return [];

    counts[record.quadrant] += 1;
    const { emotionMeta } = record;
    const cellKey = `${emotionMeta.valence}:${emotionMeta.energy}`;
    const occurrence = occupied.get(cellKey) || 0;
    occupied.set(cellKey, occurrence + 1);

    const angle = occurrence * 2.39996;
    const radius = occurrence === 0 ? 0 : 0.055 + ((occurrence - 1) % 3) * 0.035;
    const intensity = clamp(Number(raw.intensity) || 3, 1, 5);

    return [{
      id: raw.id || `${raw.date || raw.createdAt || 'emotion'}-${index}`,
      emotion: raw.emotion,
      icon: emotionMeta.icon,
      color: emotionMeta.color,
      date: raw.date || raw.dateTime || raw.createdAt || '',
      intensity,
      quadrant: record.quadrant,
      x: clamp(Number(emotionMeta.valence) * 0.38 + Math.cos(angle) * radius, -0.92, 0.92),
      y: clamp(Number(emotionMeta.energy) * 0.38 + Math.sin(angle) * radius, -0.92, 0.92),
    }];
  });

  return { points, counts, total: points.length };
}
