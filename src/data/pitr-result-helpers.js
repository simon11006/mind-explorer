const RISK_LEVELS = ['excellent', 'good', 'normal', 'attention', 'danger'];
const AREA_KEYS = ['stress', 'resources', 'selfImage', 'additionalStressors', 'pdi'];

export function parsePitrJson(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const stripped = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  try {
    return JSON.parse(stripped);
  } catch (_error) {
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(stripped.slice(start, end + 1));
      } catch (_inner) {
        return null;
      }
    }
  }
  return null;
}

function cleanString(value) {
  return typeof value === 'string' ? value : '';
}

function cleanArray(value) {
  return Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item.trim()) : [];
}

function normalizeArea(value) {
  const area = value && typeof value === 'object' ? value : {};
  return {
    observed: cleanString(area.observed),
    interpretation: cleanString(area.interpretation),
    note: cleanString(area.note),
  };
}

export function normalizePitrStudentAnalysis(raw) {
  const report = raw?.studentReport || raw;
  if (!report || typeof report !== 'object') return null;
  return {
    title: cleanString(report.title) || '비 내리는 날 내 마음 탐험 결과',
    weatherSummary: cleanString(report.weatherSummary),
    strengths: cleanString(report.strengths),
    encouragement: cleanString(report.encouragement),
    nextSteps: cleanArray(report.nextSteps),
  };
}

export function normalizePitrTeacherAnalysis(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rawAreas = raw.areas && typeof raw.areas === 'object' ? raw.areas : {};
  const areas = {};
  AREA_KEYS.forEach((key) => {
    areas[key] = normalizeArea(rawAreas[key]);
  });
  return {
    summary: cleanString(raw.summary),
    areas,
    strengths: cleanArray(raw.strengths),
    attentionPoints: cleanArray(raw.attentionPoints),
    conversationStarters: cleanArray(raw.conversationStarters),
    supportPlan: cleanArray(raw.supportPlan),
    riskLevel: RISK_LEVELS.includes(raw.riskLevel) ? raw.riskLevel : 'normal',
    safetyNote: cleanString(raw.safetyNote),
  };
}
