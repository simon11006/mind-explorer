// AI 결과가 실제 React 결과지에서 요구하는 객체·배열·숫자 형식을 지키도록 한다.
export function createDemoReportSchema(value, path = '') {
  if (Array.isArray(value)) return { type: 'array', items: value.length ? createDemoReportSchema(value[0], path) : { type: 'string' }, minItems: value.length, maxItems: value.length };
  if (value && typeof value === 'object') return {
    type: 'object', required: Object.keys(value), additionalProperties: false,
    properties: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, createDemoReportSchema(v, `${path}.${k}`)])),
  };
  if (typeof value === 'number') return { type: 'number' };
  if (typeof value === 'boolean') return { type: 'boolean' };
  if (value === null) return { type: 'null' };
  if (/riskLevel|overallRiskLevel/.test(path)) return { type: 'string', enum: ['excellent', 'good', 'normal', 'attention', 'danger'] };
  if (/categoryStatus\./.test(path)) return { type: 'string', enum: ['excellent', 'good', 'needs_attention', 'needs_support'] };
  return { type: 'string', minLength: 1 };
}

export function validateDemoReportShape(template, value, path = 'report') {
  if (Array.isArray(template)) {
    if (!Array.isArray(value)) throw new Error(`보고서 배열 오류: ${path}`);
    if (template.length && !value.length) throw new Error(`보고서 항목 누락: ${path}`);
    value.forEach((entry, i) => { if (template.length) validateDemoReportShape(template[0], entry, `${path}[${i}]`); });
  } else if (template && typeof template === 'object') {
    if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error(`보고서 객체 오류: ${path}`);
    for (const [key, child] of Object.entries(template)) validateDemoReportShape(child, value[key], `${path}.${key}`);
  } else if (template === null ? value !== null : typeof template !== typeof value) {
    throw new Error(`보고서 형식 오류: ${path}`);
  }
  if (typeof value === 'string' && /categoryStatus\./.test(path) && !['excellent', 'good', 'needs_attention', 'needs_support'].includes(value)) throw new Error(`영역 상태 오류: ${path}`);
  if (typeof value === 'string' && /riskLevel|overallRiskLevel/.test(path) && !['excellent', 'good', 'normal', 'attention', 'danger'].includes(value)) throw new Error(`위험도 오류: ${path}`);
}
