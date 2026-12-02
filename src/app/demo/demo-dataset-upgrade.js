import { buildDemoDataset, DEMO_SCHOOL } from './demo-seed.js';

export const DEMO_DRAWING_SEED_VERSION = 5;

// 저장된 체험의 학교 필드와 복합 키만 옮긴다. 사용자가 쓴 답변·그림은 보존한다.
export function migrateDemoSchool(value) {
  if (typeof value === 'string') {
    if (value === '체험초') return DEMO_SCHOOL;
    return value.replace(/^(comprehensive_)?체험초_/, (_, prefix = '') => `${prefix}${DEMO_SCHOOL}_`);
  }
  if (Array.isArray(value)) return value.map(migrateDemoSchool);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [migrateDemoSchool(key), migrateDemoSchool(child)]));
  }
  return value;
}

export function refreshDemoSchool(fs, storage) {
  const before = fs.serialize();
  const after = JSON.stringify(migrateDemoSchool(JSON.parse(before)));
  if (before === after) return false;
  fs.hydrate(after);
  // localStorage는 런타임이 이미 체험 전용 저장소로 격리한 뒤다.
  for (let i = 0; storage && i < storage.length; i++) {
    const key = storage.key(i);
    const raw = storage.getItem(key);
    try { storage.setItem(key, JSON.stringify(migrateDemoSchool(JSON.parse(raw)))); } catch (_) { /* JSON 이외 설정은 유지 */ }
  }
  return true;
}

// 기존 체험 탭의 시드 문서를 실제 AI 보고서(v5)로 한 번 갱신한다. 별도로 작성한 문서와 학급 설정은 유지한다.
export function refreshDemoDrawingSamples(fs, { now = Date.now() } = {}) {
  const saved = JSON.parse(fs.serialize());
  if (saved.demoSeedState?.drawingSamples?.version === DEMO_DRAWING_SEED_VERSION) return false;
  const fresh = buildDemoDataset({ now });
  const collections = ['sct_tests', 'htp_tests', 'kfd_tests', 'pitr_tests', 'personalityResults', 'relationshipResults', 'ai_analysis_results', 'comprehensive_reports', 'personalityTeacherReports', 'relationshipTeacherReports'];
  fs.seed(Object.fromEntries(collections.map((name) => [name, fresh[name]])));
  // 기존 체험 탭도 검사 화면의 API 연결 여부 확인을 통과하도록 갱신한다. 실제 키는 서버에만 있다.
  fs.seed({ teachers: { 'demo-teacher': { ...(saved.teachers?.['demo-teacher'] || fresh.teachers['demo-teacher']), apiKey: 'demo-managed-ai' } } });
  fs.seed({ demoSeedState: { drawingSamples: { version: DEMO_DRAWING_SEED_VERSION } } });
  return true;
}
