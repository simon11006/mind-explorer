import { emotionFamilyOf } from '../../data/emotion-catalog.js';
import { FAMILY_ORDER, FAMILY_TITLES, FAMILY_EMOJIS, FAMILY_ACCENTS } from '../../data/emotion-grid.js';

// stats.emotionGroups({[emotionName]: record[]})를 감정 가족별로 묶는다.
// FAMILY_ORDER 순, 빈 가족은 생략. 알 수 없는 family는 neutral로 안전 배치
// (emotionFamilyOf 자체가 이미 neutral 폴백을 하므로 여기서는 그 결과를 그대로 믿는다).
export function computeFamilyEmotionGroups(emotionGroups) {
  const buckets = { joy: [], calm: [], sad: [], anger: [], worry: [], neutral: [] };
  for (const emotionName of Object.keys(emotionGroups || {})) {
    const family = emotionFamilyOf(emotionName);
    const target = buckets[family] ? family : 'neutral';
    buckets[target].push(...emotionGroups[emotionName]);
  }

  const out = [];
  for (const family of FAMILY_ORDER) {
    if (buckets[family].length === 0) continue;
    out.push({
      family,
      title: FAMILY_TITLES[family],
      emoji: FAMILY_EMOJIS[family],
      color: FAMILY_ACCENTS[family],
      count: buckets[family].length,
      records: buckets[family],
    });
  }
  return out;
}
