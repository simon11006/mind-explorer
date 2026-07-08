// KFD(동적가족화) AI 응답 파싱 + 정규화 순수 함수들.
// htp-module-classic.js의 parseJsonResponse와 같은 전략(마크다운 펜스 제거 → JSON.parse
// → 첫 '{'~마지막 '}' 추출 재시도 → 그래도 실패하면 null)을 따르되, 이 파일만의 새 코드로 작성.
// Firestore/fetch/React 의존 없음 — 순수 함수만.

const RISK_LEVELS = ['excellent', 'good', 'normal', 'attention', 'danger'];
const AREA_KEYS = ['actions', 'styles', 'symbols', 'dynamics', 'figures'];

export function parseKfdJson(text) {
  if (typeof text !== 'string' || text.trim() === '') {
    return null;
  }

  const stripped = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  try {
    return JSON.parse(stripped);
  } catch (error) {
    // 아래 폴백으로 진행
  }

  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    const candidate = stripped.slice(start, end + 1);
    try {
      return JSON.parse(candidate);
    } catch (error) {
      return null;
    }
  }

  return null;
}

export function normalizeStudentAnalysis(raw) {
  if (raw === null || raw === undefined) {
    return null;
  }

  return {
    greeting: typeof raw.greeting === 'string' ? raw.greeting : '',
    familyStrengths: Array.isArray(raw.familyStrengths) ? raw.familyStrengths : [],
    heartMessage: typeof raw.heartMessage === 'string' ? raw.heartMessage : '',
    familyActivity: typeof raw.familyActivity === 'string' ? raw.familyActivity : '',
    cheerMessage: typeof raw.cheerMessage === 'string' ? raw.cheerMessage : '',
  };
}

function normalizeArea(rawArea) {
  const area = (rawArea && typeof rawArea === 'object') ? rawArea : {};
  return {
    observed: typeof area.observed === 'string' ? area.observed : '',
    interpretation: typeof area.interpretation === 'string' ? area.interpretation : '',
    note: typeof area.note === 'string' ? area.note : '',
  };
}

export function normalizeTeacherAnalysis(raw) {
  if (raw === null || raw === undefined) {
    return null;
  }

  const rawAreas = (raw.areas && typeof raw.areas === 'object') ? raw.areas : {};
  const areas = {};
  for (const key of AREA_KEYS) {
    areas[key] = normalizeArea(rawAreas[key]);
  }

  return {
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    areas,
    strengths: Array.isArray(raw.strengths) ? raw.strengths : [],
    attentionPoints: Array.isArray(raw.attentionPoints) ? raw.attentionPoints : [],
    homeConnection: Array.isArray(raw.homeConnection) ? raw.homeConnection : [],
    riskLevel: RISK_LEVELS.includes(raw.riskLevel) ? raw.riskLevel : 'normal',
    safetyNote: typeof raw.safetyNote === 'string' ? raw.safetyNote : '',
  };
}
