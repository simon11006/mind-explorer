// 학급 설정(감정 단계 등) 순수 헬퍼. Firestore 접근은 클래식 래퍼(class-emotion-level.js)에서 한다.
import { MAX_LEVEL, getDefaultLevel } from './emotion-catalog.js';

// 학급 설정 문서 id: 학교_학년_반 (특수문자 제거 — comprehensive_reports와 동일한 정규화 규칙).
export function classSettingsDocId(school, grade, cls) {
  const san = (v) => String(v == null ? '' : v).replace(/[^a-zA-Z0-9가-힣]/g, '');
  return `${san(school)}_${san(grade)}_${san(cls)}`;
}

// 저장된 설정 + 학년으로 현재 감정 단계 결정. 값 없으면 학년 기본값. 1~MAX_LEVEL로 클램프.
export function resolveEmotionLevel(settingData, grade) {
  const raw = settingData && settingData.emotionLevel;
  const n = parseInt(raw, 10);
  if (Number.isFinite(n) && n >= 1) return Math.min(n, MAX_LEVEL);
  return getDefaultLevel(grade);
}
